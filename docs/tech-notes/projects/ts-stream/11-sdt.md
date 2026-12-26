---
title: SDT 业务描述表
description: 从业务标识关联到频道名称与服务提供者。
date: 2025-12-14T14:43:16+08:00
book: /tech-notes/projects/TS码流解析工具
chapter: 11
---

# SDT 业务描述表 {#第十一章-sdt表的解析}

## 11.1 SDT 表的概念 {#_11-1-sdt表的概念}

> "SDT描述了业务内容及信息，连接了NIT、EIT和PMT（PSI）"

SDT 表被切分成业务描述段（service_description_section），由 PID 为 0x0011 的 TS 包传输（BAT 段也由 PID 为 0x0011 的 TS 包传输，但 table_id 不同）。

描述现行 TS（即包含 SDT 表的 TS）的 SDT 表的任何段的 table_id 都为 0x42，且具有相同的 table_id_extension（transport_stream_id）以及相同的 original_network_id。

指向非现行 TS 的 SDT 表的任何段的 table_id 都应取 0x46。

SDT 的标志：

PID = 0x0011 table_id = 0x42（discribe actual TS，现行 TS）

table_id = 0x46（discribe not actual TS，非现行 TS）

## 11.2 SDT 包字段解释 {#_11-2-sdt包字段解释}

下表是 SDT 结构：

| Syntax（句法结构）               | No. of bits（所占位数） | Identifier（识别符） | Note（注释）                                                   |
| ------------------------------ | --------------------- | ------------------ | ------------------------------------------------------------ |
| service_description_section(){ |                       |                    |                                                              |
| table_id                       | 8                     | uimsbf             | 表标识符                                                     |
| Section_syntax_indicator       | 1                     | bslbf              | 段语法指示符，通常设置为“1”                                  |
| Reserved_future_use            | 1                     | bslbf              | 预留使用                                                     |
| Reserved                       | 2                     | bslbf              | 保留                                                         |
| Section_length                 | 12                    | uimsbf             |                                                              |
| transport_stream_id            | 16                    | uimsbf             | 传输流标识符，给出 TS 的识别号                                 |
| Reserved                       | 2                     | bslbf              | 保留                                                         |
| Version_number                 | 5                     | bslbf              |                                                              |
| Current_next_indicator         | 1                     | bslbf              |                                                              |
| Section_number                 | 8                     | uimsbf             |                                                              |
| last_section_number            | 8                     | uimsbf             |                                                              |
| original_nerwork_id            | 16                    | uimsbf             |                                                              |
| reserved_future_use            | 8                     | bslbf              | 预留使用                                                     |
| for(i=0;i<N;i++){              |                       |                    |                                                              |
| service_id                     | 16                    | uimsbf             |                                                              |
| reserved_future_use            | 8                     | bslbf              | 预留使用                                                     |
| EIT_schedule_flag              | 1                     | bslbf              | EIT 时间表标志，1 位，若为“1”，则 EIT schedule 信总在当前 TS 中，为“0”，则 TS 中不存在 EIT schedule 信息 |
| EIT_present_following_flag     | 1                     | bslbf              | EIT 当前后续标志，1 位，若为“1”，则 EIT_present_fol lowing 信息在当前 TS 中，为“0”，则 TS 中不存在 EIT_present._following 信息。 |
| running_status                 | 3                     | uimsbf             |                                                              |
| freed_CA_mode                  | 1                     | bslbf              | 自由条件接收模式，1 位，“0”表示无 CA,“1”表示有 CA               |
| descriptors_loop_length        | 12                    | uimsbf             | 描述符循环长度                                               |
| for(i=0;i<N;i++){              |                       |                    |                                                              |
| descriptor()                   |                       |                    |                                                              |
| }                              |                       |                    |                                                              |
| }                              |                       |                    |                                                              |
| CRC_32                         | 32                    | rpchof             |                                                              |
| }                              |                       |                    |                                                              |

## 11.3 SDT 结构体 {#_11-3-sdt结构体}

```C++
typedef struct t_ts_sdt_info
{
    unsigned int unService_ID                                       : 16;   // 业务ID
    unsigned int unReserved_Future_use_Third                        : 6;
    unsigned int unEIT_Schedule_Flag                                : 1;
    unsigned int unEIT_Present_Following_Flag                       : 1;
    unsigned int unRunning_Status                                   : 3;
    unsigned int unFree_CA_Mode                                     : 1;    // 1 代表节目加密
    unsigned int unDescriptor_Loop_Length                           : 12;   // 描述子的长度
    unsigned char aucDescriptor[MAX_CAT_DESCRIPTOR];                   // 描述子

    int nDes;
    int nTag[50];
    int nPos[50];
} T_TS_SDT_INFO;

//这是SDT表的结构体
typedef struct t_ts_sdt
{
    unsigned char table_id                      :8;
    unsigned char section_syntax_indicator      :1;
    unsigned short section_len                  :12;
    unsigned short transport_stream_id          :16;
    unsigned char version_number                :5;
    unsigned char current_next_indicator        :1;
    unsigned char section_number                :8;
    unsigned char last_section_number           :8;
    unsigned int original_network_id            :16;
    unsigned int crc                            :32;

    T_TS_SDT_INFO sdtInfos[MAX_SDT_INFO_COUNT];

    int nDesLen;
    int nTag[50];
    int nPos[50];
    int nDs;

} T_TS_SDT;
```

## 11.4 SDT 表解析函数 ParseTsSDT() {#_11-4-sdt表解析函数parsetssdt}

### 11.4.1 主要思路

1. 函数声明和输入参数解释：
   1. 函数名：`ParseTsSdt`
   2. 函数描述：用于解析 SDT 表的数据。
   3. 输入参数：`sdtData`，指向 SDT 表数据的无符号字符数组。
2. 初始化变量：
   1. 声明一个指向无符号字符的指针变量 `data`，用于操作 SDT 表数据。
   2. 声明一个名为 `sdt` 的结构体变量，类型为 `T_TS_SDT`，并通过 `memset` 函数将其初始化为 0。
   3. 声明 `nSectionPostion` 和 `nServiceCount`，用于记录 SDT 数据段的位置和业务计数。
3. 解析 SDT 表头信息：
   1. 使用指针 `data` 解析 SDT 表的不同字段，提取 SDT 表头部分的信息。
   2. 读取并保存 SDT 表头部的各字段，包括 `table_id`、`section_syntax_indicator`、`section_len`、`version_number`、`current_next_indicator`、`section_number`、`last_section_number` 和 `original_network_id`。
4. 提取 CRC 字段：
   1. 通过位操作和移位将 SDT 表的 CRC 字段从原始数据中提取出来，存储在结构体变量 `sdt` 的 `crc` 字段中。
5. 解析 SDT 数据部分：
   1. 使用循环对 SDT 数据段进行解析，每次循环跳过一个业务的数据，移动到下一个业务的位置。
   2. 从数据中读取并保存业务相关信息，包括 `unService_ID`、`unReserved_Future_use_Third`、`unEIT_Schedule_Flag`、`unEIT_Present_Following_Flag`、`unRunning_Status`、`unFree_CA_Mode` 和 `unDescriptor_Loop_Length`。
   3. 如果业务有描述子，使用 `memcpy` 函数将描述子数据复制到结构体变量 `sdt` 的相应数组中，然后调整循环位置。
6. 输出调试信息（可选）：
   1. 根据条件编译指令 `#ifdef PRINTF_DEBUG_SDT`，在调试模式下输出各字段的值以及解析后的描述子信息。
   2. 打印 SDT 表头部信息，以 16 进制形式显示各字段的值。
   3. 对每个业务循环进行输出，显示业务相关的信息。
   4. 如果业务有描述子，调用 `ParseDescriptorReTag` 函数对描述子进行解析，并打印解析结果。
7. 函数结尾：函数执行结束，结束花括号表示函数的结束。

这个函数的主要思路是首先解析 SDT 表的表头信息，然后提取 CRC 字段并解析 SDT 数据部分中的业务信息和描述子。如果在调试模式下，函数还会输出调试信息以便于检查解析结果。

### 11.4.2 主要代码

```C++
void ParseTsSdt(unsigned char* const sdtData)
{
    unsigned char *data = NULL;

    T_TS_SDT sdt = {0};

    memset(&sdt, 0x0, sizeof(sdt));

    data = sdtData;
    int nSectionPostion = 0;                // POS定位
    int nServiceCount = 0;                  // 业务计数

    //解析SDT表头信息
    sdt.table_id = data[0];
    sdt.section_syntax_indicator = ((data[1]>>7)&0x1);
    sdt.section_len = ((data[1]&0xf)<<8) | data[2];
    sdt.version_number = ((data[5]>>1) & 0x1f);
    sdt.current_next_indicator = ((data[5]) & 0x1);
    sdt.section_number = data[6];
    sdt.last_section_number = data[7];
    sdt.original_network_id = ((data[8]<<8) | data[9]);

    sdt.crc = ((data[sdt.section_len+3-4]<<24) | (data[sdt.section_len+3-3]<<16) | (data[sdt.section_len+3-2]<<8) | data[sdt.section_len+3-1]);

    //解析SDT数据部分
        for (nSectionPostion = 11; nSectionPostion < sdt.section_len + 3 - 4; nSectionPostion += 5)
    {
        sdt.sdtInfos[nServiceCount].unService_ID = (data[nSectionPostion] << 8) | data[1 + nSectionPostion];
        sdt.sdtInfos[nServiceCount].unReserved_Future_use_Third = data[2 + nSectionPostion] >> 2;
        sdt.sdtInfos[nServiceCount].unEIT_Schedule_Flag = (data[2 + nSectionPostion] >> 1) & 0x01;
        sdt.sdtInfos[nServiceCount].unEIT_Present_Following_Flag = data[2 + nSectionPostion] & 0x01;
        sdt.sdtInfos[nServiceCount].unRunning_Status = data[3 + nSectionPostion] >> 5;
        sdt.sdtInfos[nServiceCount].unFree_CA_Mode = (data[3 + nSectionPostion] >> 4) & 0x01;
        sdt.sdtInfos[nServiceCount].unDescriptor_Loop_Length = ((data[3 + nSectionPostion] & 0x0f) << 8) | data[4 + nSectionPostion];
        if (sdt.sdtInfos[nServiceCount].unDescriptor_Loop_Length > 0)
        {
            // 描述子接收，长度为unDescriptor_Loop_Length
            memcpy(sdt.sdtInfos[nServiceCount].aucDescriptor, data + nSectionPostion + 5, sdt.sdtInfos[nServiceCount].unDescriptor_Loop_Length);

            // 下次要跳的位置，需要+上Loop_Length
            nSectionPostion += sdt.sdtInfos[nServiceCount].unDescriptor_Loop_Length;
        }

        // 业务计数++；
        nServiceCount++;
    }

    #ifdef PRINTF_DEBUG_SDT
    int nServiceLoopTime = 0;       // 业务循环计数
    char acOutputPrefix[OUTPUT_PREFIX_SIZE] = { 0 };        // 描述子
    //输出表头信息
    printf("table_id: 0x%02X\n", sdt.table_id);
    printf("section_syntax_indicator: 0x%02X\n", sdt.section_syntax_indicator);
    printf("section_len: 0x%02X(%d)\n", sdt.section_len,sdt.section_len);
    printf("transport_stream_id: 0x%04X\n", sdt.transport_stream_id);
    printf("version_number: 0x%02X\n", sdt.version_number);
    printf("current_next_indicator: 0x%02X\n", sdt.current_next_indicator);
    printf("section_number: 0x%02X(%d)\n", sdt.section_number,sdt.section_number);
    printf("last_section_number: 0x%02X(%d)\n", sdt.last_section_number,sdt.last_section_number);
    printf("original_network_id: 0x%04X\n", sdt.original_network_id);
    //输出数据信息
        for (nServiceLoopTime = 0; nServiceLoopTime < nServiceCount; nServiceLoopTime++)
    {
        printf ("\nSDT_Service Number: %d\n", nServiceLoopTime + 1);
        printf ("SDT.SDT_info[%d].Service_id: 0x%02x\n", nServiceLoopTime, sdt.sdtInfos[nServiceLoopTime].unService_ID);
        printf ("SDT.SDT_info[%d].Reserved_future_use_third: 0x%02x\n", nServiceLoopTime, sdt.sdtInfos[nServiceLoopTime].unReserved_Future_use_Third);
        printf ("SDT.SDT_info[%d].EIT_schedule_flag: 0x%02x\n", nServiceLoopTime, sdt.sdtInfos[nServiceLoopTime].unEIT_Schedule_Flag);
        printf ("SDT.SDT_info[%d].EIT_present_following_flag: 0x%02x\n", nServiceLoopTime, sdt.sdtInfos[nServiceLoopTime].unEIT_Present_Following_Flag);
        printf ("SDT.SDT_info[%d].Running_status: 0x%02x\n", nServiceLoopTime, sdt.sdtInfos[nServiceLoopTime].unRunning_Status);
        printf ("SDT.SDT_info[%d].Free_CA_mode: 0x%02x\n", nServiceLoopTime, sdt.sdtInfos[nServiceLoopTime].unFree_CA_Mode);
        printf ("SDT.SDT_info[%d].Descriptor_loop_length: 0x%02x\n", nServiceLoopTime,sdt.sdtInfos[nServiceLoopTime].unDescriptor_Loop_Length);

        if (sdt.sdtInfos[nServiceLoopTime].unDescriptor_Loop_Length > 0)
        {
            memset(acOutputPrefix, 0, OUTPUT_PREFIX_SIZE);
            printf ("Descriptor_Num : %d\n", sdt.sdtInfos[nServiceLoopTime].nDes);

           sdt.sdtInfos[nServiceLoopTime].nDes = ParseDescriptorReTag(sdt.sdtInfos[nServiceLoopTime].aucDescriptor
                                                             , sdt.sdtInfos[nServiceLoopTime].unDescriptor_Loop_Length
                                                             , acOutputPrefix
                                                             , sdt.sdtInfos[nServiceLoopTime].nTag
                                                             , sdt.sdtInfos[nServiceLoopTime].nPos);

            printf ("Descriptor_Num : %d\n", sdt.sdtInfos[nServiceLoopTime].nDes);
        }
    }


    #endif


}
```

## 11.5 SDT 表数据部分 {#_11-5-sdt表数据部分}

数据部分依然是使用 ParseDescriptorReTag 去解析，已经写在了上面的主要代码中了。

1. Service Provider Name（服务提供商名称）：
   1. "Service Provider Name" 是指提供数字电视业务的公司、机构或组织的名称。
   2. 这个名称通常是业务的品牌名、运营商名或频道所有者的名称。它可以帮助观众识别业务的来源，以及可能的内容风格。
   3. 服务提供商名称通常是静态的，对于同一个频道，在不同的时间段内通常是保持不变的。
2. Service Name（服务名称）：
   1. "Service Name" 是指数字电视业务（频道或服务）的名称。
   2. 这个名称用于描述业务的内容，通常会简要说明频道的主题、类型或内容。例如，"体育频道"、"新闻频道"、"电影频道"等。
   3. 服务名称是可以根据频道播放的内容而变化的，例如，同一个频道在不同时间段可能播放不同类型的节目，因此服务名称可能会随之变化。
