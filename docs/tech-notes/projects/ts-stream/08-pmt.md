---
title: PMT 节目映射表
description: 从节目映射表获取各音视频分量的类型和 PID。
date: 2025-12-14T14:43:16+08:00
book: /tech-notes/projects/TS码流解析工具
chapter: 8
---

# PMT 节目映射表 {#第八章-pmt表的解析}

> "PMT是连接节目号与节目元素的桥梁"

## 8.1 PMT 表的概念 {#_8-1-pmt表的概念}

PMT 在传送流中用于指示组成某一套节目的**视频、音频和数据**在传送流中的**位置**，即对应的 TS 包的 **PID** **值**，以及每路节目的节目时钟参考（PCR）字段的位置。

PMT 表的标志：

PID = 值由编码器选择 table_id = 0x02

PMT 表的数据部分的抽象结构如下：

## 8.2 PMT 包字段解释 {#_8-2-pmt包字段解释}

下表是 PMT 结构：

| Syntax（句法结构）         | No. of bits（所占位数） | Identifier（识别符） | Note（注释）                                                   |
| ------------------------ | --------------------- | ------------------ | ------------------------------------------------------------ |
| program_map_section(){   |                       |                    |                                                              |
| table_id                 | 8                     | uimsbf             | 表标识符                                                     |
| Section_syntax_indicator | 1                     | bslbf              | 段语法指示符，通常设置为“1”                                  |
| "0"                      | 1                     | bslbf              | zero                                                         |
| Reserved                 | 2                     | bslbf              | 保留                                                         |
| Section_length           | 12                    | uimsbf             | 从 program_number 到 CRC_32 的字节长度                           |
| program_number           | 16                    | uimsbf             | 节目号，与 service_id 对应                                     |
| Reserved                 | 2                     | bslbf              | 保留                                                         |
| Version_number           | 5                     | bslbf              | 版本号，如果 PMT 有更新，则 Version_number 会加一来通知复用程序需要重新接受节目信息，否则不会改变 |
| Current_next_indicator   | 1                     | bslbf              | 当前后续标志符，一般是 0                                      |
| Section_number           | 8                     | uimsbf             | 当前段号                                                     |
| last_section_number      | 8                     | uimsbf             | 当前表最后一个段的段号                                       |
| reserved                 | 3                     | bslbf              | 保留                                                         |
| PCR_PID                  | 13                    | uimsbf             | 节目参考时钟，制定了包含 NIT 的 TS 包的 PID，解复用程序不适用该参数 |
| reserved                 | 4                     | bslbf              | 保留                                                         |
| program_info_length      | 12                    | uimsbf             | 头两位为“00”                                                 |
| for(i=0;i<N;i++){        |                       |                    |                                                              |
| descriptor()             |                       |                    |                                                              |
| }                        |                       |                    |                                                              |
| for(i=0;i<N1;i++){       |                       |                    |                                                              |
| stream_type              | 8                     | uimsbf             | 标志数据类型是 Video 还是 Audio 还是其他                         |
| reserved                 | 3                     | bslbf              | 保留                                                         |
| elementary_PID           | 13                    | uimsbf             | 即 ES_PID，音视频或者其他数据 PID；13 位，指定了包含 program element 的 TS 包的 PID |
| reserved                 | 4                     | bslbf              | 保留                                                         |
| ES_info_length           | 12                    | uimsbf             | 头两位为"00"，表示 N2 个描述符的信息长度                       |
| for(i=0;i<N2;i++){       |                       |                    |                                                              |
| descriptor()             |                       |                    |                                                              |
| }                        |                       |                    |                                                              |
| }                        |                       |                    |                                                              |
| CRC_32                   | 32                    | rpchof             |                                                              |
| }                        |                       |                    |                                                              |

我们注意到，在 PMT 的数据部分有两个循环、两个 **descriptor()**，这是描述符数据。第一个 **descriptor()**的长度由**program_info_length** 确定，第二个描述符里面的内容由 **ES_info_length** 来确定。

**PAT 表在十六进制视图中的解析结果如下：**

## 8.3 PMT 结构体 {#_8-3-pmt结构体}

```C++
//这是PMT表数据净荷的结构体(components部分)
typedef struct t_ts_stream
{
    unsigned char stream_type;
    unsigned short elementary_pid;
    int es_info_length;
    unsigned char aucDescriptor[MAX_PMT_PROGRAM_DESCRIPTOR];

    int unESNums;   // 每一个type下的ES描述子的种类
    int nTag[50];   // tag 分别是多少
    int nESPos[50]; // buffer 对应的位置

    int nAudioNums;
    int nVideoNums;
} T_TS_STREAM;

//这是PMT表的结构体
typedef struct t_ts_pmt
{
    unsigned short pmtIsFind;               //这是用来判断是否找到PMT表的

    // PMT表固定字段
    unsigned char table_id;                 // 8位，取值范围0x00~0xFF
    unsigned char section_syntax_indicator; // 1位，取值范围0x00~0x01
    unsigned short section_len;             // 12位，取值范围0x0000~0x0FFF
    unsigned short program_number;          // 16位，取值范围0x0000~0xFFFF
    unsigned char version_num;              // 5位，取值范围0x00~0x1F
    unsigned char current_next_indicator;   // 1位，取值范围0x00~0x01
    unsigned char section_number;           // 8位，取值范围0x00~0xFF
    unsigned char last_section_number;      // 8位，取值范围0x00~0xFF

    // PMT表可变字段
    unsigned short pcr_pid;                 // 13位，取值范围0x0000~0x1FFF
    unsigned short program_info_length;     // 12位，取值范围0x0000~0x0FFF

    unsigned char aucProgramDescriptor[MAX_PMT_PROGRAM_DESCRIPTOR];

    int nTag[50];
    int nPIPos[50];

    unsigned short streamNum;               //用于记录已解析的节目流数量

    T_TS_STREAM streams[MAX_TS_PMT_DESCRIPTOR];


    unsigned int crc;
    int unPILNums;
    int nStreamCount;   // StreamType

} T_TS_PMT;
```

## 8.4 PMT 表解析函数 ParseTsPmt() {#_8-4-pmt表解析函数parsetspmt}

### 8.4.1 主要思路

1. 初始化变量，包括循环计数器（`i`）、长度（`sectionLen`、`program_info_length`、`es_info_length`）、以及指向当前数据位置的指针（`data`）。
2. 初始化临时结构体 `pmt`，用于存储解析得到的 PMT 数据。使用 `memset` 清除结构体内容。
3. 将 `pmtData` 的地址赋给 `data` 指针，以便在函数内部访问 `pmtData` 中的数据。
4. 解析 PMT 头部字段，如 `table_id`、`section_syntax_indicator`、`section_len`、`program_number` 等。如果 `table_id` 不匹配预期的 PMT 表 ID，则返回（表示不是 PMT 表）。
5. 如果节目信息描述部分的长度（`program_info_length`）大于 0，解析该部分并将其复制到 `pmt.aucProgramDescriptor` 中。
6. 计算节目流信息部分的长度，并更新 `data` 指针和 `sectionLen`，使其指向节目流信息部分的开头。
7. 使用循环解析每个节目流信息：a. 解析 `stream_type`、`elementary_pid` 和 `es_info_length` 字段。b. 更新 `data` 指针和 `sectionLen`。c. 增加循环计数器 `i` 和节目流数量计数器 `pmt.streamNum`。
8. 将 `pmt.pmtIsFind` 设置为 1，表示找到了 PMT 表。
9. 将解析后的 PMT 数据复制到全局变量 `g_TsPmt`。
10. 如果定义了 `PRINTF_DEBUG_PMT`，则输出解析得到的 PMT 信息，包括头部字段、节目信息描述、节目流信息和 CRC。

### 8.4.2 主要代码

```C++
void ParseTsPmt(unsigned char* const pmtData)
{
    // 定义循环变量 i，用于迭代节目流信息。
    int i = 0;

    // 定义变量 sectionLen，用于存储PMT数据的section长度。
    int sectionLen = 0;

    // 定义变量 program_info_length，用于存储节目信息部分的长度。
    int program_info_length = 0;

    // 定义变量 es_info_length，用于存储节目流信息部分的长度。
    int es_info_length = 0;

    // 定义指针变量 data，用于指向当前正在解析的数据位置。
    unsigned char *data = NULL;

    // 定义结构体 pmt，用于存储解析结果的临时结构体，初始化为全0。
    T_TS_PMT pmt = {0};

    // 使用 memset 函数将 pmt 结构体清零，以便后续正确初始化。
    memset(&pmt, 0x0, sizeof(pmt));

    // 将传入的 pmtData 地址赋值给 data 指针，使得在函数内部可以通过 data 指针访问 pmtData 中的数据。
    data = pmtData;

    // 将 data 指针指向的数据的第一个字节（即PMT表的table_id）存储到 pmt.table_id 中。
    pmt.table_id = data[0];

    // 检查 pmt.table_id 是否与预期的PMT表ID（TS_PMT_TABLE_ID）相符，如果不相符，则表示这不是PMT表数据，直接返回。
    if (TS_PMT_TABLE_ID != pmt.table_id)
    {
        return;
    }

    // 解析PMT表的各个字段，并将解析得到的值存储到 pmt 结构体相应的字段中。
    pmt.table_id = data[0];
    pmt.section_syntax_indicator = ((data[1]>>7)&0x1);
    pmt.section_len = ((data[1]&0xf)<<8) | data[2];
    pmt.program_number = data[3]<<8 | data[4];
    pmt.version_num = ((data[5]>>1) & 0x1f);
    pmt.current_next_indicator = ((data[5]) & 0x1);
    pmt.section_number = data[6];
    pmt.last_section_number = data[7];
    pmt.pcr_pid = (((data[8]&0x1f)<<8) | data[9]);
    pmt.program_info_length = ((data[10]&0xf)<<8) | data[11];
    pmt.crc = ((data[pmt.section_len+3-4]<<24) | (data[pmt.section_len+3-3]<<16) | (data[pmt.section_len+3-2]<<8) | data[pmt.section_len+3-1]);

    if(pmt.program_info_length > 0)
    {
        memcpy(pmt.aucProgramDescriptor, data+12, pmt.program_info_length);
    }

    // 解析PMT表的section长度，并将其存储到 pmt.section_len 中。这里使用了位操作将两个字节的数据合并成一个16位的长度值。
    sectionLen = ((data[1]&0xf)<<8) | data[2];

    // 移动 data 指针到PMT表的节目信息部分开始的位置（偏移量为10），同时更新 sectionLen，减去已解析的字节数和CRC的长度（7个字节）。
    data += 10;
    sectionLen -= (7+4);



    // 移动 data 指针到PMT表的节目流信息部分开始的位置，同时更新 sectionLen。
    data += 2;
    sectionLen -= 2;


    // 移动 data 指针到PMT表的节目流信息部分结束的位置，同时更新 sectionLen。
    data += program_info_length;
    sectionLen -= program_info_length;

    // 使用循环解析节目流信息部分，每个节目流信息由5个字节组成，包括节目流类型和节目流的PID。循环会一直执行，直到解析完所有节目流信息或达到最大节目流数限制（MAX_TS_STREAM_NUM）。
    while (sectionLen > 0)
    {
        if (i >= MAX_TS_PMT_DESCRIPTOR)
        {
            break;
        }

        // 解析节目流类型和节目流的PID(components部分)，将其存储到 pmt.streams[i] 结构体中，并更新 data 指针和 sectionLen。
        pmt.streams[i].stream_type = data[0];
        pmt.streams[i].elementary_pid = (((data[1]&0x1f)<<8) | data[2]);
        es_info_length = ((data[3]&0xf)<<8) | data[4];
        pmt.streams[i].es_info_length = es_info_length;

        data += 5;
        sectionLen -= 5;

        data += es_info_length;
        sectionLen -= es_info_length;

        i++;

        // 更新 pmt.streamNum 记录已解析的节目流数量。
        pmt.streamNum = i;
    }

    // 将 pmt.pmtIsFind 设置为1，表示找到了PMT表。
    pmt.pmtIsFind = 1;

       // 将解析完的PMT表数据拷贝到传入的 g_TsPmt 指针所指向的结构体中，实现数据的返回。
    memcpy(g_TsPmt, &pmt, sizeof(pmt));


    // 输出解析得到的PMT表信息，包括版本号和节目流的类型和PID。
    #ifdef PRINTF_DEBUG_PMT

        char acOutputPrefix[OUTPUT_PREFIX_SIZE] = { 0 };
        printf("table_id: 0x%02X\n", pmt.table_id);
        printf("section_syntax_indicator: 0x%01X\n", pmt.section_syntax_indicator);
        printf("section_length: 0x%02X (%d)\n", pmt.section_len, pmt.section_len);
        printf("program_number: 0x%04X\n", pmt.program_number);
        printf("version_number: 0x%02X\n", pmt.version_num);
        printf("current_next_indicator: 0x%01X\n", pmt.current_next_indicator);
        printf("section_number: 0x%02X (%d)\n", pmt.section_number, pmt.section_number);
        printf("last_section_number: 0x%02X (%d)\n", pmt.last_section_number, pmt.last_section_number);
        printf("pcr_pid: 0x%04X (%d)\n", pmt.pcr_pid, pmt.pcr_pid);
        printf("program_info_length: 0x%04X (%d)\n", pmt.program_info_length, pmt.program_info_length);

        if ( pmt.program_info_length > 0)
        {
            memset(acOutputPrefix, 0, OUTPUT_PREFIX_SIZE);
            // snprintf(acOutputPrefix, OUTPUT_PREFIX_SIZE, "program_info_descriptor:");
            printf("program_info_descriptor:\n");
            pmt.unPILNums = ParseDescriptorReTag(pmt.aucProgramDescriptor, pmt.program_info_length, acOutputPrefix, pmt.nTag, pmt.nPIPos);
        }


        printf("streamNum: %hu\n", pmt.streamNum);

        // components部分
        for (int i = 0; i < pmt.streamNum; i++)
        {
            printf("components %d:\n", i + 1);
            printf("    stream_type: 0x%02X  \xE2\x87\x92  %s \n", pmt.streams[i].stream_type, STREAM_TYPE_NAME(pmt.streams[i].stream_type));
            printf("    elementary_pid: 0x%04X (%d)\n", pmt.streams[i].elementary_pid, pmt.streams[i].elementary_pid);
            printf("    es_info_length: 0x%04X\n", pmt.streams[i].es_info_length);
        }

        printf("crc_32: 0x%08X\n", pmt.crc);
    #endif
}
```

## 8.5 PMT 表数据部分 {#_8-5-pmt表数据部分}

我们可以从 PMT 字段解释的图中观察到，PMT 表有两个循环，第一个循环里面的是描述子 program_info_length，关于描述子的详细内容可以参考补充部分的原始流描述子。

由于描述子部分的解析太多样化，因此使用了一个描述子解析函数，在输出部分去解析描述子。就像下面这样：

```C++
        if ( pmt.program_info_length > 0)
        {
            memset(acOutputPrefix, 0, OUTPUT_PREFIX_SIZE);
            // snprintf(acOutputPrefix, OUTPUT_PREFIX_SIZE, "program_info_descriptor:");
            printf("program_info_descriptor:\n");
            pmt.unPILNums = ParseDescriptorReTag(pmt.aucProgramDescriptor, pmt.program_info_length, acOutputPrefix, pmt.nTag, pmt.nPIPos);
        }
```

第二个循环里面是 components 的内容。

这一部分的内容相对统一和简单，因此我使用结构体数组存储解析。结构体的代码如下：

```C++
//这是PMT表数据净荷的结构体(components部分)
typedef struct t_ts_stream
{
    unsigned char stream_type;
    unsigned short elementary_pid;
    int es_info_length;
    unsigned char aucDescriptor[MAX_PMT_PROGRAM_DESCRIPTOR];

    int unESNums;   // 每一个type下的ES描述子的种类
    int nTag[50];   // tag 分别是多少
    int nESPos[50]; // buffer 对应的位置

    int nAudioNums;
    int nVideoNums;
} T_TS_STREAM;
```

`stream_type` 占 8 位，表示对应 PID 承载的节目分量类型。常见取值见下表。

| 值          | 描述                                                 |
| ----------- | ---------------------------------------------------- |
| 0x00        | ITU-T\|ISO/IEC 保留                                   |
| 0x01        | ISO/IEC 11172 视频                                    |
| 0x02        | ITU-T Rec.H.262\|ISO/IEC 13818-2 视频                 |
| 0x03        | ISO/IEC 11172 音频                                    |
| 0x04        | ISO/IEC 13818-3 音频                                  |
| 0x05        | ITU-T Rec.H.222.0\|ISO/IEC 13818-1 私用分段           |
| 0x06        | 含有私用数据的 ITU-T Rec.H.222.0\|ISO/IEC 13818-1 分组 |
| 0x07        | ISO/IEC 13522 MHEG                                   |
| 0x08        | ITU-T Rec.H.222.0\|ISO/IEC 13818-1 DSM CC            |
| 0x09        | ITU-T Rec.H.222.0\|ISO/IEC 13818-1/11172-1           |
| 0x10 ~ 0x7F | ITU-T Rec.H.222.0\|ISO/IEC 13818-1 保留               |
| 0x80 ~ 0xFF | 用户私有                                             |

由于 **Stream type** 有很多值对应不同的描述内容，因此我定义了这些类型的宏。

```C++
#define STREAM_TYPE_NAME(type) ( \
    type == 0x01 ? "MPEG-1 Video" : \
    type == 0x02 ? "iso/iec 13818-2 video" : \
    type == 0x03 ? "iso/iec 11172 audio" : \
    type == 0x05 ? "iso/iec 13818-1 private section" : \
    "Unknown" \
)
```

然后再输出的地方这样写

```C++
printf("    stream_type: 0x%02X  \xE2\x87\x92  %s \n", pmt.streams[i].stream_type, STREAM_TYPE_NAME(pmt.streams[i].stream_type));
```
