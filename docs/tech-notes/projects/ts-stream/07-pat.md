---
title: PAT 节目关联表
description: 按节目编号查找对应的节目映射表。
date: 2025-12-14T14:43:16+08:00
book: /tech-notes/projects/TS码流解析工具
chapter: 7
---

# PAT 节目关联表 {#第七章-pat表的解析}

> "PAT是机顶盒接收的入口点，是它获取数据的开始"

## 7.1 PAT 表的概念 {#_7-1-pat表的概念}

TS 流中包含一个或者多个 PAT 表（节目关联表）。PAT 表由 PID 为 0x0000 的 TS 包传送，作用是为复用的每一路传送流提供出所包含的节目和节目编号，以及对应节目的节目映射表（PMT）的位置，即 PMT 的 TS 包的包标识符（PID）的值，同时还提供网络信息表（NIT）的位置，即 NIT 的 TS 包的包标识符（PID）的值。

PAT 表的标志：

PID = 0x0000 table_id = 0x00

PAT 表的数据部分的抽象结构如下：

数据部分主要存储了节目号以及该节目对应的 PMT 表的 PID 号。

## 7.2 PAT 包字段解释 {#_7-2-pat包字段解释}

| Syntax（句法结构）               | No. of bits（所占位数） | Identifier（识别符） | Note（注释）                                                   |
| ------------------------------ | --------------------- | ------------------ | ------------------------------------------------------------ |
| program_association_section(){ |                       |                    |                                                              |
| table_id                       | 8                     | uimsbf             | 固定为 0x00                                                  |
| Section_syntax_indicator       | 1                     | bslbf              | 段语法标志位，固定为 1                                       |
| "0"                            | 1                     | bslbf              | 固定为 0                                                      |
| Reserved                       | 2                     | bslbf              | 保留位，一般都是 0                                            |
| Section_length                 | 12                    | uimsbf             | 从这个段后面开始直到结束的所有字节（不包括它本身，包括 CRC）  |
| transport_stream_id            | 16                    | uimsbf             | 表示该传输流的 ID，区别于同一个网络中其它多路复用流。        |
| Reserved                       | 2                     | bslbf              | 保留位，一般都是 0                                            |
| Version_number                 | 5                     | uimsbf             | 标注当前节目的版本。当检测到这个字段改变时，说明 TS 流中的节目已经变化了，程序必须重新搜索节目。 |
| Current_next_indicator         | 1                     | bslbf              | 表示发送的 PAT 表是当前有效还是下一个 PAT 有效。             |
| Section_number                 | 8                     | uimsbf             | 当前段号码                                                   |
| last_section_number            | 8                     | uimsbf             | 表示该表的最后一个段的段号                                   |
| for(i=0;i<N;i++){              |                       |                    |                                                              |
| program_number                 | 16                    | uimsbf             | 节目频道号                                                   |
| reserved                       | 3                     | bslbf              |                                                              |
| if(program_number == 0){       |                       |                    |                                                              |
| network_PID                    | 13                    | uimsbf             | 表示网络信表（NIT）的 PID，节目号为 0 时对应 ID 为 network_PID。 |
| }                              |                       |                    |                                                              |
| else{                          |                       |                    |                                                              |
| program_map_PID                | 13                    | uimsbf             | PMT 表的 PID                                                   |
| }                              |                       |                    |                                                              |
| }                              |                       |                    |                                                              |
| CRC_32                         | 32                    | rpchof             | CRC 校验值                                                    |
| }                              |                       |                    |                                                              |

表格里的循环部分是 PAT 的有效载荷。各字段的助记符可以对照第二章的补充说明。

**PAT 表在软件中的解析结果如下：**

**PAT 表在十六进制视图中的解析结果如下：**

## 7.3 PAT 结构体 {#_7-3-pat结构体}

```C++
//这是program号和他对应的pid号的结构体
typedef struct t_ts_program
{
    unsigned short program_number;
    unsigned short program_map_pid;
} T_TS_PROGRAM;

//这是PAT表的结构体
typedef struct t_ts_pat
{
    unsigned char table_id;                 // 8位，取值范围0x00~0xFF
    unsigned char section_syntax_indicator; // 1位，取值范围0x00~0x01
    unsigned short section_len;             // 12位，取值范围0x0000~0x0FFF
    unsigned short transport_stream_id;     // 16位，取值范围0x0000~0xFFFF
    unsigned char version_num;              // 5位，取值范围0x00~0x1F
    unsigned char current_next_indicator;   // 1位，取值范围0x00~0x01
    unsigned char section_number;           // 8位，取值范围0x00~0xFF
    unsigned char last_section_number;      // 8位，取值范围0x00~0xFF
    unsigned short programNum;              //这是计算节目数量的
    T_TS_PROGRAM programs[MAX_TS_PROGRAM_NUM];
    unsigned int crc;
} T_TS_PAT;
```

## 7.4 PAT 解析函数 ParseTsPat() {#_7-4-pat解析函数parsetspat}

### 7.4.1 主要思路

1. 创建 data 指针来移动读取 SectionBuffer 里面的内容
2. 创建 PAT 表的结构体 pat 储存解析很好的 PAT 表数据
3. 解析 PAT 表头部分数据到结构体里
4. 通过 for 循环，借由 Section_Length 计算还未解析的数据长度作为循环跳出条件读取数据部分到结构体数组里面（由于 PAT 表的数据部分的结构是固定的，所以可以用结构体数组来储存）
5. 使用 memcpy 函数将解析好的 pat 赋值给全局变量
6. 使用#ifdef 撰写输出部分的函数，这样可以在.h 的头文件中通过注释选择是否执行打印语句

### 7.4.2 主要代码

```C++
/*************************************************************************************************************************
* 函数名：ParseTsPat
* 函数介绍：从段缓存SectionBuffer中解析PAT表数据，提取其中的节目信息并输出，最后保存到全局变量g_TsPat中
* 输入参数：SectionBuffer段缓存数组
* 输出参数：无
* 返回值  ：void
***************************************************************************************************************************/
void ParseTsPat( unsigned char *SectionBuffer)
{

    //i：用于循环迭代节目信息。
    int i = 0;
    //sectionLen：用于计算还未解析的PAT数据部分的section长度。
    int sectionLen = 0;
    //data：用于指向当前正在解析的数据位置。
    unsigned char *data = NULL;
    //创建一个T_TS_PAT结构体，用于存储解析得到的PAT表数据。
    T_TS_PAT pat = {0};
    // 使用 memset 函数将 pat 结构体清零，以便后续正确初始化。
    memset(&pat, 0x0, sizeof(pat));
    // 将 data 指针指向的数据的第一个字节（即PAT表的table_id）处。
    data = SectionBuffer;

    // 解析PAT表头部信息
    pat.table_id = data[0];
    pat.section_syntax_indicator = ((data[1]>>7)&0x1);
    pat.section_len = ((data[1]&0xf)<<8) | data[2];
    pat.transport_stream_id = data[3]<<8 | data[4];
    pat.version_num = ((data[5]>>1) & 0x1f);
    pat.current_next_indicator = ((data[5]) & 0x1);
    pat.section_number = data[6];
    pat.last_section_number = data[7];
    pat.crc = ((data[pat.section_len+3-4]<<24) | (data[pat.section_len+3-3]<<16) | (data[pat.section_len+3-2]<<8) | data[pat.section_len+3-1]);

    // 解析PAT表的section_length的值
    sectionLen = ((data[1]&0xf)<<8) | data[2];

    // 移动 data 指针到PAT表有效载荷的位置（偏移量为8），同时更新 sectionLen，减去已解析的字节数和CRC的长度（5个字节）。
    // 虽然在结构上CRC在循环后面，但当我们的sectionLen减少到0时，也刚好读到循环的末尾，所以这里不会出错
    data += 8;
    sectionLen -= (5+4);

    // 使用循环解析节目信息部分，每个节目信息由4个字节组成，包括节目编号和节目映射PID。循环会一直执行，直到解析完所有节目信息或达到最大节目数限制（MAX_TS_PROGRAM_NUM）。
    while (sectionLen > 0)
    {
        //这里我们强行设置了最大节目数为8，如果超过了8个节目，就不再解析了
        if (i >= MAX_TS_PROGRAM_NUM)
        {
            break;
        }
        // 解析节目编号和节目映射PID，将其存储到 pat.programs[i] 结构体中，并更新 data 指针和 sectionLen。
        pat.programs[i].program_number = ((data[0]<<8) | data[1]);
        if (0 != pat.programs[i].program_number)
        {
            pat.programs[i].program_map_pid = (((data[2]&0x1f)<<8) | data[3]);
        }

        //一个loop的长度是4个字节所以在读取完之后让data指针往后移4个字节
        data += 4;
        //剩下还未解析的PAT长度减去4个字节
        sectionLen -= 4;

        i++;

        // 更新 pat.programNum 记录已解析的节目数量。
        pat.programNum = i;
    }

    // 将解析完的PAT表数据拷贝到全局变量g_TsPat 指针所指向的结构体中，实现数据的返回。
    memcpy(&g_TsPat, &pat, sizeof(pat));


// 如果定义了 PRINTF_DEBUG_PAT 宏，将输出解析得到的PAT表信息。
#ifdef PRINTF_DEBUG_PAT
    // printf("\nPAT table : \n");
    printf("table_id: 0x%02X\n", pat.table_id);
    printf("section_syntax_indicator: 0x%01X\n", pat.section_syntax_indicator);
    printf("section_len: 0x%03X(%d)\n", pat.section_len, pat.section_len);
    printf("transport_stream_id: 0x%04X\n", pat.transport_stream_id);
    printf("version_num: 0x%02X\n", pat.version_num);
    printf("current_next_indicator: 0x%01X\n", pat.current_next_indicator);
    printf("section_number: 0x%02X(%d)\n", pat.section_number, pat.section_number);
    printf("last_section_number: 0x%02X(%d)\n", pat.last_section_number, pat.last_section_number);
    printf("programNum: %d\n", pat.programNum);

    for (int i = 0; i < pat.programNum; i++)
    {
        printf("Program %d: program_number: 0x%04X(%d) \xE2\x87\x92 pid: 0x%04X(%d)\n",
               i + 1, pat.programs[i].program_number, pat.programs[i].program_number, pat.programs[i].program_map_pid, pat.programs[i].program_map_pid);
    }

    printf("crc_32: 0x%08X\n", pat.crc);
#endif
}
```

### 7.4.3 注意点和改进

1. 我们这段代码使用变量 i 作为节目数量的存储器，限制了最大节目数为 8。但是如果实际的 PAT 中的节目数量超过了这个限制，可能导致部分数据丢失。可以考虑更灵活的方法来处理这种情况，如动态分配内存等。
2. Magic Number 解释：在输出调试信息时，我使用了类似 `\xE2\x87\x92` 的字符串，这是 Unicode 编码中的字符。也就是箭头等符号 "→"。
3. 内存拷贝和结构体赋值：在代码的最后使用 `memcpy` 将解析结果拷贝到全局变量 `g_TsPat`，这个操作可以通过直接赋值结构体的方式来完成，避免不必要的拷贝操作。
