---
title: NIT 网络信息表
description: 整理广播网络、传输流和相关描述子。
date: 2025-12-14T14:43:16+08:00
book: /tech-notes/projects/TS码流解析工具
chapter: 9
---

# NIT 网络信息表 {#第九章-nit表的解析}

## 9.1 NIT 表的概念 {#_9-1-nit表的概念}

> "NIT描述了数字电视网络中与网络相关的信息"

NIT 描述了数字电视网络中与网络相关的信息，但这个表本身的信息有限，更多的信息是依靠插入表中的描述符来提供的。NIT 常用的描述符（描述子）有：网络名称描述符（network_name_descriptor）、有线传送系统（cable_delivery_system_descriptor）、业务列表描述符（service_list_descriptor）和链接描述符（linkage_descriptor）。

NIT 的标志：

P1D=0x0010

table_id=0x40 的即描述现行网络

table_id=0x41 的即描述非现行网络

这里我们只考虑描述现行网络（table_id=0x40）的情况

知识点：

- NIT 表被切分为网络信息段（network_information_section）
- 任何 NIT 的段都必须由 PID 为 0x0010 的 TS 包传输
- 现行网络的 NIT 表任何段的 table_id 值应为 0x40，且具有相同的 table_id_extension 即（network_id）；
- 现行网络以外的其他网络 NIT 表的段 table_id 值应为 0x41

看不懂没关系，我们直接看结构

## 9.2 NIT 包字段解释 {#_9-2-nit包字段解释}

下表是 NIT 表结构：

| Syntax（句法结构）               | No. of bits（所占位数） | Identifier（识别符） | Note（注释）                                                   |
| ------------------------------ | --------------------- | ------------------ | ------------------------------------------------------------ |
| network_information_section(){ |                       |                    |                                                              |
| table_id                       | 8                     | uimsbf             | 0x40/0x41                                                    |
| Section_syntax_indicator       | 1                     | bslbf              | 段语法指示符，通常设置为“1”                                  |
| Reserved_future_use            | 1                     | bslbf              | zero                                                         |
| Reserved                       | 2                     | bslbf              | 保留                                                         |
| Section_length                 | 12                    | uimsbf             | 从 Network_id 到 CRC_32 的字节长度                               |
| Network_id                     | 16                    | uimsbf             | 网络 D 号码，DVB 内唯一的一个号码，标志不同的电视台             |
| Reserved                       | 2                     | bslbf              | 保留                                                         |
| Version_number                 | 5                     | bslbf              | 版本号，如果有更新，则 Version_number 会加一来通知复用程序需要重新接受节目信息，否则不会改变 |
| Current_next_indicator         | 1                     | bslbf              | 当前后续标志符，一般是 0                                      |
| Section_number                 | 8                     | uimsbf             | 当前段号                                                     |
| last_section_number            | 8                     | uimsbf             | 当前表最后一个段的段号                                       |
| Reserved_future_use            | 3                     | bslbf              | 保留                                                         |
| Network_descriptors_length     | 12                    | uimsbf             | 网络描述符长度，字节单位                                     |
| for(i=0;i<N;i++){              |                       |                    |                                                              |
| descriptor()                   |                       |                    |                                                              |
| }                              |                       |                    |                                                              |
| reserved_future_use            | 4                     | bslbf              |                                                              |
| transport_stream_loop_length   | 12                    | uimsbf             |                                                              |
| for(i=0;i<N1;i++){             |                       |                    |                                                              |
| transport_stream_id            | 16                    | uimsbf             | 网络 ID                                                       |
| original_network_id            | 16                    | uimsbf             | 16bits 原始网络 ID.如 original._network_id=transport_stream_id 说明该 TS 流是直播节目。 |
| reserved_future_use            | 4                     | bslbf              |                                                              |
| transport_descriptors_length   | 12                    | uimsbf             | 描述符长度                                                   |
| for(i=0;i<N2;i++){             |                       |                    |                                                              |
| descriptor()                   |                       |                    |                                                              |
| }                              |                       |                    |                                                              |
| }                              |                       |                    |                                                              |
| CRC_32                         | 32                    | rpchof             |                                                              |
| }                              |                       |                    |                                                              |

描述子部分：

注意到 NIT 结构里出现了两个循环，分别成为第一层循环和第二层循环；每层循环都插入了一个描述符，也就是一共插入了两个描述符。这两个描述符的特点如下：

| 第一层描述符 | 作用域是针对整个网络的，如插入网络名称描述符、链接描述符等   |
| ------------ | ------------------------------------------------------------ |
| 第二层描述符 | 作用域是第一层循环所代表的一个 TS 流，如插入有线传输系统描述符 |

NIT 表各层的描述子 `Descriptor()` 包括：

**第一层（First descriptor loop）**

Linkage descriptor

Multilingual network name descriptor

Network name descriptor

**第二层（Second descriptor loop）**

Delivery system descriptor

Service list descriptor

Frequency list descriptor

## 9.3 NIT 结构体 {#_9-3-nit结构体}

```C++
typedef struct t_ts_nit_transport_stream
{
    unsigned short transport_stream_id          :16; // 16位
    unsigned short original_network_id          :16; // 16位
    unsigned short transport_descriptors_length :12; // 16位
    unsigned char transport_descriptors[MAX_NIT_TS_DESCRIPTORS];
    // 在这里添加描述符的其他字段，根据实际需要定义具体的字段
    int nDesNums2;
    int nTag[50];
    int nPos[50];

} T_TS_NIT_TRANSPORT_STREAM;

//这是NIT表的结构体
typedef struct t_ts_nit
{
    unsigned char table_id                      :8;
    unsigned char section_syntax_indicator      :1;
    unsigned short section_len                  :12;
    unsigned short network_id                   :16;
    unsigned char version_number                :5;
    unsigned char current_next_indicator        :1;
    unsigned char section_number                :8;
    unsigned char last_section_number           :8;
    unsigned int network_descriptors_length     :12;

    unsigned char network_descriptors[MAX_NIT_TS_DESCRIPTORS]; // 网络描述符，这里定义为缓存区，特别大不好分析，具体类型根据实际情况确定

    unsigned int transport_stream_loop_length;

    T_TS_NIT_TRANSPORT_STREAM transport_streams[MAX_NIT_STREAM_NUM]; // 传输流，这里定义为结构体类型

    unsigned int crc                            :32;

    int nDesNums1;
    int nTag[50];
    int nPos[50];

    int nStreamCount;
} T_TS_NIT;
```

从这里可以看到，我们对两个描述子的处理是不同的，主要是第二层循环里面除了循环不断地描述子还有只出现一次的东西，transport_stream_id 等，因此在第二个循环那里使用了结构体数组来处理。

## 9.4 NIT 表解析函数 ParseTsNit() {#_9-4-nit表解析函数parsetsnit}

### 9.4.1 主要思路

从 NIT 开始，各表都按**读取表头、解析描述子、输出结果**的顺序处理。相同类型的描述子共用解析函数。

1. 初始化变量和结构体：
   1. 初始化各种计数器、位置指示器等变量，用于循环遍历数据。
   2. 声明并初始化一个结构体 `T_TS_NIT`（网络信息表结构体）的实例 `nit`，并将其各成员初始化为零。
2. 获取数据指针：
   1. 将传入的 `nitData` 指针赋值给 `data`，以便操作数据。
3. 解析 NIT 表头信息：
   1. 提取并解析 NIT 表头部分的各字段信息，如表 ID、段语法指示位、段长度、网络 ID、版本号等。
4. 解析网络描述子（描述子一）：
   1. 提取网络描述子的长度信息，并复制实际描述子数据到 `nit.network_descriptors` 数组中。
5. 解析传输流循环：
   1. 通过循环遍历解析传输流信息，这些信息包含在传输流循环中。
   2. 根据 `nit.transport_stream_loop_length` 确定循环的次数，循环中包含多个传输流的数据。
   3. 解析每个传输流的 ID、原始网络 ID 以及传输描述子长度。
6. 解析传输描述子（描述子二）：
   1. 如果传输描述子长度大于零，复制传输描述子数据到相应传输流的 `transport_descriptors` 数组中。
7. 打印输出解析结果（仅在调试模式下）：
   1. 使用条件编译，如果定义了 `PRINTF_DEBUG_NIT` 宏，将解析的各字段信息打印到控制台。
   2. 输出 NIT 表头信息，包括各字段的十六进制和十进制表示。
   3. 输出网络描述子（描述子一）的解析结果，如果存在的话。
   4. 遍历输出每个传输流的 ID、原始网络 ID 以及传输描述子的解析结果。

### 9.4.2 主要代码

```C++
void ParseTsNit(unsigned char* const nitData)
{
    int i = 0;
    int nitNetworkDescriptorLength = 0;
    int nTransportStreamPostion = 0;
    int nTransportStreamCount = 0;
    unsigned char *data = NULL;

    T_TS_NIT nit = {0};

    // 初始化结构体
    memset(&nit, 0x0, sizeof(nit));

    data = nitData;

    // 解析NIT表头信息
    nit.table_id = data[0];
    nit.section_syntax_indicator = ((data[1] >> 7) & 0x1);
    nit.section_len = ((data[1] & 0xf) << 8) | data[2];
    nit.network_id = data[3] << 8 | data[4];
    nit.version_number = ((data[5] >> 1) & 0x1f);
    nit.current_next_indicator = ((data[5]) & 0x1);
    nit.section_number = data[6];
    nit.last_section_number = data[7];

    nit.network_descriptors_length = ((data[8] & 0x0f) << 8 | data[9]);
    nit.crc = ((data[nit.section_len + 3 - 4] << 24) | (data[nit.section_len + 3 - 3] << 16) |
               (data[nit.section_len + 3 - 2] << 8) | data[nit.section_len + 3 - 1]);

    // 复制网络描述子（描述子一）
    memcpy(nit.network_descriptors, data + 10, nit.network_descriptors_length);

    nit.transport_stream_loop_length = ((data[10 + nit.network_descriptors_length] & 0x0f) << 8) |
                                       data[11 + nit.network_descriptors_length];

    nitNetworkDescriptorLength = nit.network_descriptors_length;

    for (nTransportStreamPostion = 10 + nit.network_descriptors_length + 2;
         nTransportStreamPostion < nit.section_len + 3 - 4; nTransportStreamPostion += 6)
    {
        // 解析传输流信息
        nit.transport_streams[nTransportStreamCount].transport_stream_id =
            (data[nTransportStreamPostion] << 8) | data[1 + nTransportStreamPostion];

        nit.transport_streams[nTransportStreamCount].original_network_id =
            (data[2 + nTransportStreamPostion] << 8) | data[3 + nTransportStreamPostion];

        nit.transport_streams[nTransportStreamCount].transport_descriptors_length =
            ((data[4 + nTransportStreamPostion] & 0x0f) << 8) | data[5 + nTransportStreamPostion];

        if (0 != nit.transport_streams[nTransportStreamCount].transport_descriptors_length)
        {
            // 复制传输描述子（描述子二的内层循环）
            memcpy(nit.transport_streams[nTransportStreamCount].transport_descriptors,
                   data + nTransportStreamPostion + 6,
                   nit.transport_streams[nTransportStreamCount].transport_descriptors_length);
            nTransportStreamPostion += nit.transport_streams[nTransportStreamCount].transport_descriptors_length;
        }
        nTransportStreamCount++; // 增加总计数
    }
    nit.nStreamCount = nTransportStreamCount;

    #ifdef PRINTF_DEBUG_NIT
    int nLoopTime = 0;
    char acOutputPrefix[OUTPUT_PREFIX_SIZE] = {0};

    // 输出表头信息
    printf("table_id: 0x%02X\n", nit.table_id);
    printf("section_syntax_indicator: 0x%01X\n", nit.section_syntax_indicator);
    printf("section_length: 0x%02X (%d)\n", nit.section_len, nit.section_len);
    printf("network_id: 0x%04X\n", nit.network_id);
    printf("version_number: 0x%02X\n", nit.version_number);
    printf("current_next_indicator: 0x%01X\n", nit.current_next_indicator);
    printf("section_number: 0x%02X (%d)\n", nit.section_number, nit.section_number);
    printf("last_section_number: 0x%02X (%d)\n", nit.last_section_number, nit.last_section_number);
    printf("network_descriptors_length: 0x%02X \n", nit.network_descriptors_length);

    // 输出网络描述子（描述子一）
    printf("network_descriptors: \n");
    if (nit.network_descriptors_length > 0)
    {
        memset(acOutputPrefix, 0, OUTPUT_PREFIX_SIZE);
        nit.nDesNums1 = ParseDescriptorReTag(nit.network_descriptors, nit.network_descriptors_length,
                                              acOutputPrefix, nit.nTag, nit.nPos);
    }

    printf("transport_stream_loop_length: 0x%02X \n", nit.transport_stream_loop_length);

    if (nit.transport_stream_loop_length)
    {
        for (nLoopTime = 0; nLoopTime < nit.nStreamCount; nLoopTime++)
        {
            printf("transport_stream_id: 0x%04X \n", nit.transport_streams[nLoopTime].transport_stream_id);
            printf("original_network_id: 0x%04X \n", nit.transport_streams[nLoopTime].original_network_id);
            printf("transport_descriptors_length: 0x%02X \n", nit.transport_streams[nLoopTime].transport_descriptors_length);

            if (nit.transport_streams[nLoopTime].transport_descriptors_length > 0)
            {
                memset(acOutputPrefix, 0, OUTPUT_PREFIX_SIZE);
                nit.transport_streams[nLoopTime].nDesNums2 = ParseDescriptorReTag(
                    nit.transport_streams[nLoopTime].transport_descriptors,
                    nit.transport_streams[nLoopTime].transport_descriptors_length,
                    acOutputPrefix, nit.transport_streams[nLoopTime].nTag,
                    nit.transport_streams[nLoopTime].nPos);
            }
        }
    }
    printf("crc: 0x%08X \n", nit.crc);
    #endif
}
```

## 9.5 NIT 表数据部分 {#_9-5-nit表数据部分}

NIT 表各层的描述子 `Descriptor()` 包括：

**第一层（First descriptor loop）**

Linkage descriptor

Multilingual network name descriptor

Network name descriptor

**第二层（Second descriptor loop）**

Delivery system descriptor

Service list descriptor

Frequency list descriptor

**地面传输系统描述子：terrestrial_delivery_system_descriptor** 下图是第二层的第一个描述子 terrestrial_delivery_system_descriptor。可以看到，该网络的中心频点（center_frequency）为 746MHz，带宽为 8MHz。注意，这个位置的描述子分为 cable、satellite 和 terrestrial 三种，长度都为 13 个字节，这使他们之间的转换变得方便；而此案例中，判断描述子是 terrestrial 的原因，是 descriptor_tag 的值是 0x5a。descriptor_tag 的值与描述子类型的对应关系如下：

| descriptor_tag | 描述子类型                             | 说明               |
| -------------- | -------------------------------------- | ------------------ |
| 0x43           | satellite_delivery_system_descriptor   | 卫星传输系统描述子 |
| 0x44           | cable_delivery_system_descriptor       | 有线传输系统描述子 |
| 0x5a           | terrestrial_delivery_system_descriptor | 地面传输系统描述子 |

**有线传输系统描述子：cable_delivery_system_descriptor** 下图是另一个码流的 NIT 表，该描述子的 descriptor_tag=0x44，即有线传输系统（有线电视），所以其携带的传输系统描述子是 cable_delivery_system_descriptor。从图中可以看出，该有线电视网络的主频点是 259MHz，符码率为 6876M，调制方式为 64QAM。需要说明的是，这里的 64QAM 并不是直接给出的，而是按照下表的规定（Modulation scheme for cable）发出的代码：

| 调制方式（十六进制） | 描述     |
| -------------------- | -------- |
| 0x00                 | 未定义   |
| 0x01                 | 16 QAM   |
| 0x02                 | 32 QAM   |
| 0x03                 | 64 QAM   |
| 0x04                 | 128 QAM  |
| 0x05                 | 256 QAM  |
| 0x06 - 0xFF          | 预留使用 |

**卫星传输系统描述子：satellite_delivery_system_descriptor** 该描述子的 descriptor_tag=0x43，即卫星传输系统，所以其携带的传输系统描述子是 satellite_delivery_system_descriptor。

**业务列表描述子：service_list_descriptor** 下图是第二层的第二个描述子 service_list_descriptor（业务列表）。它给出了业务根据其 id 和 type 排序的一种方式。从图中可以看到，该网络的有很多个业务，且四个业务均为数字电视业务。

这里的 `service_id` 与 PMT 表里的 `program_number` 相对应。原笔记单独列出的例外是 `service_type = 0x04`（NVOD reference service）。

上面描述子中，有一个 service_type 字段，它的值可参照下表 Service type coding：

| service_type                                                 | 说明（中文）       | 说明（英文）                                          |
| ------------------------------------------------------------ | ---------------- | --------------------------------------------------- |
| 0x00                                                         | 预留使用         | reserved for future use                             |
| 0x01                                                         | 数字电视业务     | digital television service                          |
| 0x02                                                         | 数字音频广播业务 | digital radio sound service                         |
| 0x03                                                         | 图文电视业务     | Teletext service                                    |
| 0x04                                                         | NVOD 参考业务     | NVOD reference service                              |
| 0x05                                                         | NVOD 时移业务     | NVOD time-shifted service                           |
| 0x06                                                         | 马赛克业务       | mosaic service                                      |
| 0x07                                                         | PAL 制编码信号    | reserved for future use                             |
| 0x08                                                         | SECAM 制编码信号  | reserved for future use                             |
| 0x09                                                         | D/D2-MAC         | reserved for future use                             |
| 0x0A                                                         | 调频广播         | advanced codec digital radio sound servic           |
| 0x0B                                                         | NTSC 制信号       | advanced codec mosaic service                       |
| 0x0C                                                         | 数据广播业务     | data broadcast service                              |
| 0x0D                                                         | 公共接口使用预留 | reserved for Common Interface Usage (EN 50221 [39]) |
| 0x0E                                                         | RCS 映射          | RCS Map (see EN 301 790 [7])                        |
| 0x0F                                                         | RCS FLS          | RCS FLS (see EN 301 790 [7])，RCS FLS               |
| 0x10                                                         | DVB MHP 业务      | DVB MHP service                                     |
| 0x11                                                         | 预留使用         | MPEG-2 HD digital television service                |
| 0x12 - 0x15                                                  | 预留使用         | reserved for future use                             |
| 0x16                                                         | 预留使用         | advanced codec SD digital television service        |
| 0x17                                                         | 预留使用         | advanced codec SD NVOD time-shifted service         |
| 0x18                                                         | 预留使用         | advanced codec SD NVOD reference service            |
| 0x19                                                         | 预留使用         | advanced codec HD digital television service        |
| 0x1A                                                         | 预留使用         | advanced codec HD NVOD time-shifted service         |
| 0x1A                                                         | 预留使用         | advanced codec HD NVOD reference service            |
| 0x1C - 0x7F                                                  | 预留使用         | reserved for future use                             |
| 0x80 - 0xFE                                                  | 用户定义         | user defined                                        |
| 0xFF                                                         | 预留使用         | reserved for future use                             |
| NOTE 1: MPEG-2 SD material should use this type NOTE 2: digital radio sound service |                  |                                                     |
