---
title: EIT 事件信息表
description: 提取节目的事件编号、开始时间和持续时间。
date: 2025-12-14T14:43:16+08:00
book: /tech-notes/projects/TS码流解析工具
chapter: 12
---

# EIT 事件信息表 {#第十二章-eit表❗}

> "EIT按时间顺序提供每一个业务所包含的事件信息"

## 12.1 EIT 表的概念 {#_12-1-eit表的概念}

这里所说的事件，即 Event；《新闻联播》是一个事件，《焦点访谈》也是一个事件。举个例子来说，EIT 表就是提供了中央一台（CCCT 1）各个时间段的节目列表的信息。

EIT 表主要提供关于 event 的信息，如 name, start time, duration 等。共有四类 EIT:

table_id = 0x4E，当前 TS 流，当前/后续事件信息

table_id = 0x4F，其他 TS 流，当前/后续事件信息

table_id = 0x50 ~ 0x5F，当前 TS 流，事件时间表信息

table_id = 0x60 ~ 0x6F，其他 TS 流，事件时间表信息

```C++
入口函数：
void ParseTsForEit(FILE *fp, unsigned char *TableBuffer,int packageLength);
void ParseTsForEit_other(FILE *fp, unsigned char *TableBuffer,int packageLength);
void ParseTsForEit_schedule_sch_other(FILE *fp, unsigned char *TableBuffer,int packageLength);
void ParseTsForEit_sch(FILE *fp, unsigned char *TableBuffer,int packageLength);
```

![获取分段后解析表头并处理描述子的流程](../TS码流解析工具.assets/image-20240925164443778.png)

EIT 即事件信息表（Event Information Table），它是 EPG 中绝大部分信息的携带者。事实上，EPG 主要就是通过 SDT 和 EIT 信息的获取和重组实现的。

SDT 只提供了频道信息，而 EIT 则提供各频道下的所有节目的信息。EIT 的主要信息也是通过插入的描述符来实现的。EIT 按照时间顺序提供每一个业务所包含的事件的相关信息（如节目名称、节目简介）。

描述现行 TS（即包含 SDT 表的 TS）的 SDT 表的任何段的 table_id 都为 0x42，且具有相同的 table_id_extension（transport_stream_id）以及相同的 original_network_id。

指向非现行 TS 的 SDT 表的任何段的 table_id 都应取 0x46。

除准视频点播（NVOD）业务之外，当前/后续表中只包含在现行传输流或其他传输流中指定业务的当前事件和按时间顺序排列的后续事件的信息，因为 NVOD 业务可能包含两个以上的事件描述。

无论是对现行传输流还是其他传输流，事件时间表都包含了以时间表的形式出现的事件列表，这些事件包括下一个事件之后的一些事件。EIT 时间表是可选的，事件信息按时间顺序排列。

## 12.2 EIT 表字段解释 {#_12-2-eit表字段解释}

EIT 表被切分成事件信息段。任何构成 EIT 表的段，都要由 PID 为 0x0012 的 TS 包传输。下表是 EIT 结构：

| Syntax（句法结构）             | No. of bits（所占位数） | Identifier（识别符） | Note（注释）                                                   |
| ---------------------------- | --------------------- | ------------------ | ------------------------------------------------------------ |
| event_information_section(){ |                       |                    |                                                              |
| table_id                     | 8                     | uimsbf             | 表标识符                                                     |
| Section_syntax_indicator     | 1                     | bslbf              | 是一个 1 位的字段，必须设置为“1”。                             |
| Reserved_future_use          | 1                     | bslbf              |                                                              |
| Reserved                     | 2                     | bslbf              |                                                              |
| Section_length               | 12                    | uimsbf             | 它指定了节的字节数，从紧随 section_length 字段之后开始，并包括 CRC。section_length 不得超过 4093，以便整个节的最大长度为 4096 字节。 |
| service_id                   | 16                    | uimsbf             | 用作标签，以识别 TS 中的此服务与 TS 中的任何其他服务区分。service_id 与相应的 program_map_section 中的 program_number 相同。 |
| Reserved                     | 2                     | bslbf              |                                                              |
| Version_number               | 5                     | bslbf              | 表示子表的版本号。当子表中携带的信息发生更改时，version_number 应增加 1。当其达到值 31 时，它将循环回 0。当 current_next_indicator 设置为“1”时，version_number 应为当前适用子表的版本号。当 current_next_indicator 设置为“0”时，version_number 应为下一个适用子表的版本号。 |
| Current_next_indicator       | 1                     | bslbf              | 当设置为“1”时，表示子表是当前适用的子表。当位设置为“0”时，表示发送的子表尚不适用，将是下一个有效的子表。 |
| Section_number               | 8                     | uimsbf             |                                                              |
| last_section_number          | 8                     | uimsbf             |                                                              |
| transport_stream_id          | 16                    | uimsbf             | 用作标签，以从传输系统中的任何其他多路复用中识别 EIT 提供的 TS。 |
| original_nerwork_id          | 16                    | uimsbf             | 标识原始传送系统的 network_id。                               |
| segment_last_section_number  | 8                     | uimsbf             | 指定该段子表的最后一个段的编号。对于非分段的子表，该字段应设置为与 last_section_number 字段相同的值。 |
| last_table_id                | 8                     | uimsbf             | 标识最后使用的 table_id                                       |
| for(i=0;i<N;i++){            |                       |                    |                                                              |
| event_id                     | 16                    | uimsbf             | 包含所描述事件的唯一分配的标识号（在服务定义内）。           |
| start_time                   | 40                    | bslbf              | 包含事件的开始时间，以协调世界时（UTC）和修正儒略日（MJD）表示（请参见附录 C）。该字段编码为 16 位，给出 MJD 的 16 位最低有效位，后跟 24 位，编码为 4 位二进制编码十进制（BCD）的 6 位数。如果开始时间未定义（例如，对于 NVOD 引用服务中的事件），则该字段的所有位均设置为“1”。例如：93/10/13 12:45:00 编码为“0xC079124500”。 |
| duration                     | 24                    | bslbf              | 包含事件的持续时间，以小时、分钟、秒为单位。格式为 6 位、4 位 BCD = 24 位。例如：01:45:30 编码为“0x014530”。 |
| running_status               | 3                     | uimsbf             | 指示事件的状态，如表格 6 中定义。对于 NVOD 引用事件，running_status 的值应设置为“0”。 |
| freed_CA_mode                | 1                     | bslbf              | 当设置为“0”时，表示事件的所有组件流未加密。当设置为“1”时，表示一个或多个流的访问受 CA 系统控制。 |
| descriptors_loop_length      | 12                    | uimsbf             | 给出以下描述符的总长度（以字节为单位）。                     |
| for(i=0;i<N;i++){            |                       |                    |                                                              |
| descriptor()                 |                       |                    |                                                              |
| }                            |                       |                    |                                                              |
| }                            |                       |                    |                                                              |
| CRC_32                       | 32                    | rpchof             | 包含 CRC 值，在处理整个私有节后，在附录 B 中定义的解码器的寄存器中产生零输出 |
| }                            |                       |                    |                                                              |

## 12.3 EIT 表结构体 {#_12-3-eit表结构体❗}

```C++
typedef struct t_ts_eit_info
{
    unsigned int Event_id                     :16;
    unsigned int Start_time[5];      // 40
    unsigned int Duration[3];        // 24
    unsigned int Running_status               :3;
    unsigned int Free_CA_mode                 :1;
    unsigned int Descriptors_loop_length      :12;
    unsigned char Descriptor[MAX_EIT_DESCRIPTOR];

    int nDes;
    int nTag[MAX_EIT_DESCRIPTOR];
    int nPos[MAX_EIT_DESCRIPTOR];

} T_TS_EIT_INFO;

//这是EIT表的结构体
typedef struct t_ts_eit
{
    unsigned char table_id                      :8;
    unsigned char section_syntax_indicator      :1;
    unsigned short section_len                  :12;
    unsigned short service_id                   :16;
    unsigned char version_number                :5;
    unsigned char current_next_indicator        :1;
    unsigned char section_number                :8;
    unsigned char last_section_number           :8;
    unsigned short transport_stream_id          :16;
    unsigned short original_network_id          :16;
    unsigned int segment_last_section_number    :8;
    unsigned int Last_table_id :8;
    unsigned int crc                            :32;

    T_TS_EIT_INFO eitInfos[MAX_EIT_INFO];
    int nEv;    // 事件的数量

} T_TS_EIT;
```

## 12.4 EIT 表解析函数 Parse_Ts_Eit {#_12-4-eit表解析函数parse-ts-eit}

由于这些解析函数的思路都是一样的因此不进行过多描述了

```C++
void ParseTsEit(unsigned char* const eitData)
{
    unsigned char *data = NULL;

    T_TS_EIT eit = {0};

    memset(&eit, 0x0, sizeof(eit));

    data = eitData;

    int nUTC_timePosition = 0;  // UTC时间位置
    int nLoopPosition = 0;      // 循环位置
    int nLoopCount = 0;         // 事件统计

    //解析EIT表头信息
    eit.table_id = data[0];
    eit.section_syntax_indicator = ((data[1]>>7)&0x1);
    eit.section_len = ((data[1]&0xf)<<8) | data[2];
    eit.service_id = (data[3] << 8) | data[4];
    eit.version_number = ((data[5]>>1) & 0x1f);
    eit.current_next_indicator = ((data[5] << 7) >> 7);
    eit.section_number = data[6];
    eit.last_section_number = data[7];
    eit.transport_stream_id = (data[8] << 8) | data[9];
    eit.original_network_id = (data[10] << 8) | data[11];
    eit.segment_last_section_number = data[12];
    eit.unLast_table_id = data[13];
    eit.crc = ((data[eit.section_len+3-4]<<24) | (data[eit.section_len+3-3]<<16) | (data[eit.section_len+3-2]<<8) | data[eit.section_len+3-1]);

    //解析EIT数据部分
    for (nLoopPosition = 14; nLoopPosition < eit.section_len +3 - 4; nLoopPosition += 12)
    {
        eit.eitInfos[nLoopCount].unEvent_id = (data[nLoopPosition + 0] << 8) | data[nLoopPosition + 1];

        for (nUTC_timePosition = 0; nUTC_timePosition < 5; nUTC_timePosition++)
        {
            eit.eitInfos[nLoopCount].aunStart_time[nUTC_timePosition] = data[nLoopPosition + nUTC_timePosition + 2];
        }

        eit.eitInfos[nLoopCount].aunDuration[0] = data[nLoopPosition + 7];
        eit.eitInfos[nLoopCount].aunDuration[1] = data[nLoopPosition + 8];
        eit.eitInfos[nLoopCount].aunDuration[2] = data[nLoopPosition + 9];

        eit.eitInfos[nLoopCount].unRunning_status = data[nLoopPosition + 10] >> 5;

        eit.eitInfos[nLoopCount].unFree_CA_mode = (data[nLoopPosition + 10] >> 4) & 0x01;

        eit.eitInfos[nLoopCount].unDescriptors_loop_length = ((data[nLoopPosition + 10] & 0x0f) << 8) | data[nLoopPosition + 11];
        if (eit.eitInfos[nLoopCount].unDescriptors_loop_length > 0)
        {
            memcpy(eit.eitInfos[nLoopCount].aucDescriptor, data + nLoopPosition + 12, eit.eitInfos[nLoopCount].unDescriptors_loop_length);
            nLoopPosition += eit.eitInfos[nLoopCount].unDescriptors_loop_length;
        }
        nLoopCount++;
    }

    #ifdef PRINTF_DEBUG_EIT
    int nLoopTime = 0;
    char acOutputPrefix[OUTPUT_PREFIX_SIZE] = { 0 };
    //输出表头信息
    printf("table_id: 0x%02X\n", eit.table_id);
    printf("section_syntax_indicator: 0x%02X\n", eit.section_syntax_indicator);
    printf("section_len: 0x%02X(%d)\n", eit.section_len,eit.section_len);
    printf("service_id: 0x%04X\n", eit.service_id);
    printf("version_number: 0x%02X\n", eit.version_number);
    printf("current_next_indicator: 0x%02X\n", eit.current_next_indicator);
    printf("section_number: 0x%02X(%d)\n", eit.section_number,eit.section_number);
    printf("last_section_number: 0x%02X(%d)\n", eit.last_section_number,eit.last_section_number);
    printf("transport_stream_id: 0x%04X\n", eit.transport_stream_id);
    printf("original_network_id: 0x%04X\n", eit.original_network_id);
    printf("segment_last_section_number: 0x%02X(%d)\n", eit.segment_last_section_number,eit.segment_last_section_number);
    printf("last_table_id: 0x%02X\n", eit.unLast_table_id);

    //输出数据信息
    for (nLoopTime = 0; nLoopTime < nLoopCount; nLoopTime++)
    {
        char acUTC_time[50] = { 0 };
        printf ("EIT->EIT_info[%d].Event_id: 0x%02x\n", nLoopTime, eit.eitInfos[nLoopTime].unEvent_id);
        FormatUTC_TimeFormMJD(acUTC_time, eit.eitInfos[nLoopTime].aunStart_time);
        printf ("EIT->EIT_info[%d].Start_time: %s\n", nLoopTime, acUTC_time);
        printf ("EIT->EIT_info[%d].Duration: %02x:%02x:%02x\n", nLoopTime, eit.eitInfos[nLoopTime].aunDuration[0], eit.eitInfos[nLoopTime].aunDuration[1], eit.eitInfos[nLoopTime].aunDuration[2]);
        printf ("EIT->EIT_info[%d].Running_status: 0x%02x\n", nLoopTime, eit.eitInfos[nLoopTime].unRunning_status);
        printf ("EIT->EIT_info[%d].Free_CA_mode: 0x%02x\n", nLoopTime, eit.eitInfos[nLoopTime].unFree_CA_mode);
        printf ("EIT->EIT_info[%d].Descriptors_loop_length: 0x%02x\n", nLoopTime, eit.eitInfos[nLoopTime].unDescriptors_loop_length);
        if (eit.eitInfos[nLoopTime].unDescriptors_loop_length > 0)
        {
            memset(acOutputPrefix, 0, OUTPUT_PREFIX_SIZE);
            sprintf(acOutputPrefix, "EIT->EIT_info[%d].", nLoopTime);

            eit.eitInfos[nLoopTime].nDes = ParseDescriptorReTag(eit.eitInfos[nLoopTime].aucDescriptor
                                                                          , eit.eitInfos[nLoopTime].unDescriptors_loop_length
                                                                          , acOutputPrefix
                                                                          , eit.eitInfos[nLoopTime].nTag
                                                                          , eit.eitInfos[nLoopTime].nPos);

            printf ("eit.eitInfos[nLoopTime].nDes = %d\n", &eit.eitInfos[nLoopTime].nDes);
        }
    }

    printf("crc: 0x%08X \n", eit.crc);

    #endif


}
```

## 12.5 EIT 表数据部分 {#_12-5-eit表数据部分}

EIT 表的数据部分首先是第一层的 Event 循环，其中的信息有

- event_id
- start_time
- duration
- running_status
- free_ca_mode
- descriptors_loop_length

这一部分的信息之后有一段循环的描述子 descriptor 如下：

- Component descriptor
- Content descriptor
- Data broadcast descriptor
- Extended event descriptor
- Linkage descriptor
- Multilingual component descriptor
- Parental rating descriptor
- Short event descriptor
- Telephone descriptor
- Time shifted event descriptor

展示如下：
