---
title: CAT 条件接收表
description: 了解条件接收表的结构与字段。
date: 2025-12-14T14:43:16+08:00
book: /tech-notes/projects/TS码流解析工具
chapter: 10
---

# CAT 条件接收表 {#第十章-cat表的解析}

## 10.1 CAT 表的概念 {#_10-1-cat表的概念}

> "CAT描述了节目的加密方式"

条件接收表 CAT 描述了节目的加密方式，它包含了节目的 EMM（Entitlement Management Message，即授权管理信息。描述了用户可看的节目或时间段、用户的付费等）识别 PID。它给出了一个或多个 CA 系统、EMM 流以及与 CA 相关的特定参数之间的关系。

CA 描述符既用于规定像 EMM 这样的系统范围条件接收管理信息，也用于规定像 ECM 这样的基本流特定信息。

- 如果一个基本流（Elementary Stream）是加扰的，那么包含该基本流的节目信息 PMT 中需要一个 CA 描述符
- 如果一个 TS 流中有任何一个系统范围的条件接收管理信息，则条件接收表中应有 CA 描述符。

CAT 的标志：

PID = 0x0001 table_id = 0x01

## 10.2 CAT 包字段解释 {#_10-2-cat包字段解释}

下表是 CAT 表结构：

| Syntax（句法结构）              | No. of bits（所占位数） | Identifier（识别符） | Note（注释）                                                   |
| ----------------------------- | --------------------- | ------------------ | ------------------------------------------------------------ |
| conditional_access_section(){ |                       |                    |                                                              |
| table_id                      | 8                     | uimsbf             | 表标识符                                                     |
| Section_syntax_indicator      | 1                     | bslbf              | 段语法指示符，通常设置为“1”                                  |
| "0"                           | 1                     | bslbf              | zero                                                         |
| Reserved                      | 2                     | bslbf              | 保留                                                         |
| Section_length                | 12                    | uimsbf             | 从 Reserved 到 CRC_32 的字节长度                                 |
| Reserved                      | 18                    | bslbf              | 保留                                                         |
| Version_number                | 5                     | uimsbf             | 版本号，如果有更新，则 Version_number 会加一来通知复用程序需要重新接受节目信息，否则不会改变 |
| Current_next_indicator        | 1                     | bslbf              | 当前后续标志符，一般是 0                                      |
| Section_number                | 8                     | uimsbf             | 当前段号                                                     |
| last_section_number           | 8                     | uimsbf             | 当前表最后一个段的段号                                       |
| for(i=0;i<N;i++){             |                       |                    |                                                              |
| descriptor()                  |                       |                    |                                                              |
| }                             |                       |                    |                                                              |
| CRC_32                        | 32                    | rpchof             |                                                              |
| }                             |                       |                    |                                                              |

描述子部分：

CAT 中的描述子就只有一个 CA identifier descriptor：

## 10.3 CAT 结构体 {#_10-3-cat结构体}

```C++
//这是CAT表的结构体
typedef struct t_ts_cat
{
    unsigned char table_id                      :8;
    unsigned char section_syntax_indicator      :1;
    unsigned short section_len                  :12;
    unsigned char version_number                :5;
    unsigned char current_next_indicator        :1;
    unsigned char section_number                :8;
    unsigned char last_section_number           :8;
    unsigned int crc;
    unsigned char aucDescriptor[MAX_CAT_DESCRIPTOR];

    int nDesLen;
    int nTag[50];
    int nPos[50];
    int nDs;

} T_TS_CAT;
```

## 10.4 CAT 表解析函数 ParseTsCAT() {#_10-4-cat表解析函数parsetscat}

### 10.4.1 主要思路

1. 函数声明和输入参数解释：
   1. 函数名：`ParseTsCat`
   2. 函数描述：这个函数用于解析 CAT 表的数据。
   3. 输入参数：`catData`，一个指向 CAT 表数据的无符号字符数组。
2. 初始化变量：
   1. 声明一个指向无符号字符的指针变量 `data`，用于操作 CAT 表数据。
   2. 声明一个名为 `cat` 的结构体变量，类型为 `T_TS_CAT`，并通过 `memset` 函数将其初始化为 0。
3. 解析 CAT 表头信息：
   1. 通过指针 `data` 访问 CAT 表的不同字节，提取 CAT 表头部分的信息。
   2. 读取并保存 CAT 表头部的各字段，包括 `table_id`、`section_syntax_indicator`、`section_len`、`version_number`、`current_next_indicator`、`section_number` 和 `last_section_number`。
4. 提取 CRC 字段：
   1. 通过位操作和移位将 CAT 表的 CRC 字段从原始数据中提取出来，存储在结构体变量 `cat` 的 `crc` 字段中。
5. 解析 CAT 数据部分：
   1. 如果 CAT 表的数据部分长度（`section_len - 4 - 5`）大于零，进入此部分。
   2. 使用 `memcpy` 函数从 `data` 数组中复制数据到结构体变量 `cat` 的 `aucDescriptor` 数组中，用于保存 CAT 表的描述子信息。
6. 输出调试信息（可选）：
   1. 根据条件编译指令 `#ifdef PRINTF_DEBUG_CAT`，在调试模式下输出各字段的值以及解析后的描述子信息。
   2. 打印 CAT 表头部信息，以 16 进制形式显示各字段的值。
   3. 如果 CAT 表的描述子长度大于零，调用 `ParseDescriptorReTag` 函数对描述子进行解析，并打印解析结果。
   4. 打印 CRC 字段的值。
7. 函数结尾：函数执行结束，结束花括号表示函数的结束。

这个函数的主要思路是首先解析 CAT 表的表头信息，然后提取 CRC 字段并解析 CAT 数据部分中的描述子。如果在调试模式下，函数还会输出调试信息以便于检查解析结果。

### 10.4.2 主要代码

```C++
void ParseTsCat(unsigned char* const catData)
{
    unsigned char *data = NULL;

    T_TS_CAT cat = {0};

    // 初始化结构体
    memset(&cat, 0x0, sizeof(cat));

    data = catData;

    // 解析CAT表头信息
    cat.table_id = data[0];
    cat.section_syntax_indicator = ((data[1]>>7)&0x1);
    cat.section_len = ((data[1]&0xf)<<8) | data[2];
    cat.version_number = ((data[5]>>1) & 0x1f);
    cat.current_next_indicator = ((data[5]) & 0x1);
    cat.section_number = data[6];
    cat.last_section_number = data[7];

    // 提取CRC字段
    cat.crc = ((data[cat.section_len+3-4]<<24) | (data[cat.section_len+3-3]<<16) | (data[cat.section_len+3-2]<<8) | data[cat.section_len+3-1]);

    // 解析CAT数据部分
    if ((cat.section_len - 4 - 5) > 0)
    {
        memcpy(cat.aucDescriptor, data + 8, cat.section_len - 4 - 5);
    }

    #ifdef PRINTF_DEBUG_CAT
    char acOutputPrefix[OUTPUT_PREFIX_SIZE] = { 0 };
    // 输出表头信息
    printf("table_id: 0x%02X\n", cat.table_id);
    printf("section_syntax_indicator: 0x%02X\n", cat.section_syntax_indicator);
    printf("section_len: 0x%02X (%d)\n", cat.section_len, cat.section_len);
    printf("version_number: 0x%02X\n", cat.version_number);
    printf("current_next_indicator: 0x%02X\n", cat.current_next_indicator);
    printf("section_number: 0x%02X (%d)\n", cat.section_number, cat.section_number);
    printf("last_section_number: 0x%02X (%d)\n", cat.last_section_number, cat.last_section_number);

    // 输出数据信息
    int nDescriptorLength = cat.section_len - 4 - 5;
    cat.nDesLen = nDescriptorLength;
    if(nDescriptorLength > 0)
    {
        memset(acOutputPrefix, 0, OUTPUT_PREFIX_SIZE);
        cat.nDs = ParseDescriptorReTag(cat.aucDescriptor, nDescriptorLength, acOutputPrefix, cat.nTag, cat.nPos);
    }

    printf("crc: 0x%08X \n", cat.crc);
    #endif
}
```

## 10.5 CAT 表数据部分 {#_10-5-cat表数据部分}

数据部分依然是使用 ParseDescriptorReTag 去解析，已经写在了上面的主要代码中了。
