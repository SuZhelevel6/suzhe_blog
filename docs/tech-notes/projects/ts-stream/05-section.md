---
title: 如何从传输包拼出 Section
description: 处理段起点、跨包拼接和多个段共用一个包的情况。
date: 2025-12-14T14:43:16+08:00
book: /tech-notes/projects/TS码流解析工具
chapter: 5
---

# 如何从传输包拼出 Section {#第五章-段-section-的获取}

## 段为什么重要 {#前言-段的重要性}

就是从这里开始，我的代码进行过大规模的修改和重构。因为一开始没有考虑到 Section 的问题，默认一个 PAT 表就在一个 TS 包里完整存储着。由于我所用的样例的 PAT 表比较小，这样做也没出问题，所以我就没意识到这个问题。直到看到别人的代码解析，我才知道还要考虑这部分的内容。

**可不可以不拼段（Section），直接根据 Section_length 读取相应长度的内容直接输出？不行！**因为在实际的解析过程中会发现，段的发送是**多次的、乱序的**，也就是说不仅一个包可能发送多次，还会不按照 Section_number 的顺序发送。因此我们在获取到一个个的段之后，还需要对段进行去重再拼接。如果学有余力还可以对段进行排序再输出，但是这里由于我将输出函数放到了获取一个段的函数内从而无法实现段排序。有需要的小伙伴可以考虑在段拼表的时候关注段的顺序，然后对最后的表顺序输出。

细节：

1. **段完整判断**
2. **Version 变化判断**
3. **有效负载位置**
4. **将 Section 数据拼接成 Table**
5. **根据不同的 TableId 传到不同的解析函数里进行解析**

## Section 的填充机制 {#前言-section的填充机制}

section 是通过 `section number` 和 `last section number` 保证连续的，具体的连续机制是：在任一 PID 值的 TS 包中，一个段必须在下一个段允许开始之前结束，否则就无法识别数据属于哪个段。

若一个段在 TS 包的末尾前结束了，此时不能够加载另一个段，则提供一种填充机制来填满剩余空间。该机制对包中剩下的每个字节均填充为 0xFF。

这样 table id 就不允许取值为 0xFF，以免与填充相混淆。一旦一个段的未尾出现了字节 0xFF，该 TS 包的剩余字节必然都被填充为 0xFF，从而允许解码器丢弃 TS 包的剩余部分。填充也可用一般的 adaptation_field 机制实现。

对我们来说我们只要知道，在判断段是否完整的时候不能算上填充的无效字节，在包拼接成段的时候我们也不要填充字节。

## 5.1 段的获取思路 {#_5-1-段的获取思路❗思路}

可以把解析器写成只读一遍流的形式，分别维护各 PID 的分段缓存。也可以先确定想找的 `PID` 和 `table_id`，再筛选相关包。本例采用第二种写法，每次取一个完整段，便于观察跨包拼接的过程。

1. 循环读包，检查是不是属于我们需要的段：前面已经讲了，判断属不属于一个段的标准是 `PID` 和 `table_id`，所以我们将这两个参数传给 `GetSection` 函数来筛选包。
2. 判断传输错误，根据 `transport_error_indictor` 判断，错误的包我们丢弃。
3. 判断是否是段的起始包：由于段的起始包存着段头信息，因此我们需要把段头信息单独解析段头，并将段头信息保存到 `TS_SECTION_HEAD` 结构体中。如果不是段的起始包，则直接将数据部分拷贝到我们的段缓存区中。
4. 判断是否出现版本变化：如果出现了版本的变化，是需要重新搜台的
5. 判断段是否读取完整

## 5.2 所用函数汇总细节 {#_5-2-所用函数汇总❗细节}

在本阶段部分主要写了十个函数，分别具有不同的功能，如下：

1. ParseSectionHead：解析一个 Section 的头部信息，包括 Table ID、Section 长度、版本号等。
2. JudgeOneSectionOver：判断**一个 Section 是否完整**收集完毕，用于检查是否需要继续读取 TS 包来拼接 Section。
3. CopyBufferToSection：将 TS 包的数据复制到 Section 缓冲区，用于拼接 Section 数据。
4. JudgeSectionVersionChange：**判断一个 Section 的版本是否发生了变化**，用于检查是否需要重新获取 Section 数据。
5. GetPayloadPosition：获取 TS 包的**有效负载位置**。
6. GetSection：从 TS 流中获取一个特定的 Section，根据传入的 Table ID 和 PID。该函数可能会多次读取 TS 包，直到拼接完整的 Section。
7. GetOneSectionByPid：从 TS 流中获取一个特定的 Section，与上述函数类似，但主要用于逐个获取 Section。
8. GetTable：从 TS 流中获取完整的表（可能由多个 Section 组成），根据传入的 Table ID 和 PID。此函数调用了 GetSection 函数。
9. CopySectionToTable：**将 Section 数据复制到 Table 缓冲区**，用于拼接 Table 数据。
10. OutPutByTableID：根据 Table ID 输出**解析的表数据。**

以下是函数调用结构图：

```C++
main()程序入口
│
└─ ParseTSForXXX()
   │
   └─ Parsexxx()
      │
      ├─ GetTable()拿表
      │  │
      │  ├─ GetSection()拿段
      │  │  │
      │  │  ├─ GetOneSectionByPid()拿一个段
      │  │  │  │
      │  │  │  ├─ ParseTsHeader()解析包头
      │  │  │  ├─ JudgeSectionVersionChange()版本变化
      │  │  │  ├─ JudgeOneSectionOver()判断段结束
      │  │  │  └─ GetPayloadPosition()获取有效负载
      │  │  │
      │  │  └─ CopyBufferToSection()包拼段
      │  │
      │  ├─ ParseSectionHead()解析段头
      │  └─ OutPutByTableID()输出段
      │
      └─ CopySectionToTable()段拼表
```

## 5.3 获取一个段的数据 GetOneSectionByPid() {#_5-3-获取一个段的数据getonesectionbypid}

### 5.3.1 主要思路

1. 初始化变量：在函数开头，初始化了一些变量，如 `PayloadPosition` 表示有效负载的起始位置，`nFlagSectionStart` 表示是否是段的起始包，`nAlreadyAddSection` 表示已经拼接的段长度，`SectionVersion` 表示段版本号，`IsGetSectionVersion` 表示是否获取了段版本号。
2. 定义数组和结构体：定义了一个数组 `tsPacket` 来存储 TS 包的数据，以及一个结构体 `tsPacketHeader` 来存储 TS 包的头部信息。
3. 循环读取 TS 包：进入一个无限循环，从文件中读取一个 TS 包的数据到 `tsPacket` 数组中。如果读取失败，则跳出循环。
4. 解析 TS 包头：使用 `ParseTsHeader` 函数解析 `tsPacket` 中的 TS 包头，将解析后的数据存储在 `tsPacketHeader` 结构体中。
5. 检查传输错误：检查 `tsPacketHeader` 中的传输错误指示器，如果有传输错误，输出错误信息，并继续下一次循环。
6. 检查 PID 和包头：检查 `tsPacketHeader` 中的 PID 是否与目标 PID 相符，并且检查同步字节是否为 0x47。如果条件不满足，则继续下一次循环。这一步就是根据传入的 PID 和 TableID 来过滤包了。
7. 获取有效负载位置：调用 `GetPayloadPosition` 函数获取有效负载的起始位置，如果返回值为-1，表示没有有效负载，直接进入下一次循环。
8. 判断是否为段的起始包：检查 `tsPacketHeader` 中的有效负载单元起始指示器，以及 `nFlagSectionStart` 和 `Table_Id` 是否满足条件。如果是段的起始包，解析段头信息，更新相关变量，如 `SectionNumber` 和 `LastSectionNumber`。
9. 版本号判断：如果 `IsGetSectionVersion` 为 0，表示还未获取段版本号，此时将当前段的版本号赋给 `SectionVersion`，然后将 `IsGetSectionVersion` 设置为 1。
10. 版本变化判断：调用 `JudgeSectionVersionChange` 函数判断段版本是否发生变化。如果变化，输出版本变化信息，返回 0 表示版本变化。
11. 更新段标志：如果上述条件都满足，将 `nFlagSectionStart` 设置为 1，表示已经找到了第一个 Section，开始一个段的拼接。
12. 拼接段数据：调用 `CopyBufferToSection` 函数将当前 TS 包的数据拼接到 `SectionBuffer` 中，更新 `nAlreadyAddSection`。
13. 判断段是否拼接完成：调用 `JudgeOneSectionOver` 函数判断当前段是否已经拼接完成。如果是，返回 1 表示拼接完成。
14. 处理非段起始包：如果条件不满足段的起始包的条件，且当前 TS 包的 PID 与目标 PID 相符，执行类似的逻辑，将数据拼接到 `SectionBuffer` 中。
15. 判断非段起始包是否拼接完成：同样调用 `JudgeOneSectionOver` 函数判断非段起始包是否已经拼接完成。
16. 函数结尾：函数的最后，循环继续，获取下一个 TS 包，直到循环结束。

### 5.3.2 主要代码

```C++
/*************************************************************************************************************************
* 函数名： GetOneSectionByPid
* 函数介绍：从文件中读取TS包并拼接得到特定PID和Table ID的一个完整段。
* 输入参数：fp - 指向输入文件的文件指针
*           SectionBuffer - 存储拼接段数据的缓冲区
*           PID - 要匹配的PID值
*           Table_Id - 要匹配的Table ID值
*           PackageLength - 每个TS包的长度
*           LastSectionNumber - 存储最后一个段的段号
*           SectionNumber - 存储当前段的段号
*           tsSectionHead - 存储解析的段头信息的结构体指针
* 输出参数：SectionBuffer - 存储拼接段数据的缓冲区
*           LastSectionNumber - 存储最后一个段的段号
*           SectionNumber - 存储当前段的段号
* 返回值  ：如果成功拼接到完整段，返回1，如果出现段版本号变化，返回0，如果读取文件结束，返回-1。
***************************************************************************************************************************/
int GetOneSectionByPid(FILE *fp, unsigned char *SectionBuffer, unsigned int PID, unsigned int Table_Id, int PackageLength,
                       int *LastSectionNumber, int *SectionNumber, TS_SECTION_HEAD *tsSectionHead)
{
    int PayloadPosition = -1;        // 有效负载位置初始化
    int nFlagSectionStart = 0;       // 段起始标志
    int nAlreadyAddSection = 0;      // 总计拼接段长
    int SectionVersion = 0;          // 段版本号
    int IsGetSectionVersion = 0;     // 是否获取到段版本号

    // tsPacket数组用于保存一个TS包的数据。
    unsigned char tsPacket[MAX_TS_PACKET_LEN2] = {0};

    // 先按Section最大限长来填充 0
    memset(SectionBuffer, 0, sizeof(unsigned char) * MAX_SECTION_LENGTH);

    // 名为 tsPacketHeader 的结构体变量 T_TS_PACKET_HEADER，用于存储每个TS包的头部信息。
    T_TS_PACKET_HEADER tsPacketHeader = {0};

    // 循环读取TS包
    while (1)
    {
        // 读取一个TS包，存在tsPacket数组中
        if (MAX_TS_PACKET_LEN != fread(tsPacket, 1, PackageLength, fp))
        {
            break;
        }

        // 解析TS头，从tsPacket中解析然后存到tsPacketHeader指针指向的结构体中
        ParseTsHeader(tsPacket, &tsPacketHeader);

        // 判断传输错误
        if (tsPacketHeader.transport_error_indictor)
        {
            printf("传输错误\n");
            continue;
        }

        // 看PID是不是和我们需要的PID一样。以及包头是不是0x47开始
        if ((PID == tsPacketHeader.pid) && (0x47 == tsPacketHeader.sync_byte))
        {
            PayloadPosition = GetPayloadPosition(tsPacket);

            // 如果没有有效负载说明是空包就不继续
            if (-1 == PayloadPosition)
            {
                continue;
            }

            // 判断是否是段的起始包，这里为什么要放进来(DEFAULT_TABLE_ID == Table_Id)
            if ((tsPacketHeader.playload_unit_start_indictor == 1) && (1 != nFlagSectionStart) &&
                ((Table_Id == tsPacket[PayloadPosition]) || (DEFAULT_TABLE_ID == Table_Id)))
            {
                //解析Section头
                ParseSectionHead(tsSectionHead, tsPacket);

                *SectionNumber = tsSectionHead->Section_Number;
                *LastSectionNumber = tsSectionHead->Last_Section_Number;

                if (!(IsGetSectionVersion))
                {
                    SectionVersion = tsSectionHead->Version_Number;
                    IsGetSectionVersion = 1;
                }

                // 分析Section Head 若version变化则返回0
                if (1 == JudgeSectionVersionChange(tsSectionHead, &SectionVersion))
                {
                    printf("Version 变化\n");
                    return 0; // 返回值为 0 代表version number 变化
                }

                // 更新段中起始标识
                nFlagSectionStart = 1;
                CopyBufferToSection(SectionBuffer, tsPacket, &nAlreadyAddSection, tsSectionHead, PayloadPosition);

                // 已经不是 段的首了,就开始判断段的搜集结束了没有
                if (JudgeOneSectionOver(*tsSectionHead, nAlreadyAddSection))
                {
                    return 1; // 拼接完成，返回1
                }
            }
            else if (Table_Id == tsPacket[PayloadPosition]) //不是段的起始包
            {
                if (tsPacketHeader.playload_unit_start_indictor == 1)
                {
                    CopyBufferToSection(SectionBuffer, tsPacket, &nAlreadyAddSection, tsSectionHead, 4 + 1);
                }
                else
                {
                    CopyBufferToSection(SectionBuffer, tsPacket, &nAlreadyAddSection, tsSectionHead, 4); // 负载单元起始标志为0
                }

                // 已经不是 段的首了,就开始判断段的搜集结束了没有
                if (JudgeOneSectionOver(*tsSectionHead, nAlreadyAddSection))
                {
                    return 1; // 拼接完成，返回1
                }
            }
        }
    }

    return -1; // 文件读取结束
}
```

### 5.3.3 注意点和改进

错误处理：

在函数运行的结果不符合我们的预期时，我们让函数返回了 -1。更好的做法是返回一个清晰的指示器或使用错误代码的枚举，以改进错误处理并提供更详细的错误消息。

例如：

```C++
#define FILE_READ_SUCCESS 1
#define FILE_READ_ERROR -1
#define FILE_READ_END 0

int GetOneSectionByPid(此处省略)
{
    // ...（代码略）

    // 循环读取TS包
    while (1)
    {
        // 读取一个TS包，存在tsPacket数组中
        if (MAX_TS_PACKET_LEN != fread(tsPacket, 1, PackageLength, fp))
        {
            if (feof(fp)) {
                // 文件读取结束
                return FILE_READ_END;
            } else {
                // 文件读取错误
                perror("文件读取错误");
                return FILE_READ_ERROR;
            }
        }

        // ...（继续处理逻辑）
    }

    // ...（继续处理逻辑）
}
```

## 5.4 版本变化判断函数 JudgeSectionVersionChange() {#_5-4-❗版本变化判断函数judgesectionversionchange}

思路：该函数特别简单，就是**将我们获取的 Section 头里面存储的 Version_Number 和我们已经事先存好的 Version 值进行比较，不相等就是变化了。**注意这里我们**事前存好的 Version 值**是怎么获得的呢？我在判断当前包是段的起始包之后就使用了一个值 **IsGetSectionVersion** 进行判断，初始值为 0 的时候我们读取一个 Version_Number 存进来，同时置 IsGetSectionVersion 为 1，当这个值为 1 的时候就不进行操作。

```C++
int JudgeSectionVersionChange(TS_SECTION_HEAD *tsSectionHead, int *Version)
{
    if (INITIAL_VERSION == (*Version))
    {
        (*Version) = tsSectionHead->Version_Number;
    }

    if ((*Version) != tsSectionHead->Version_Number) // 若版本号已经不一样了
    {
        return 1;
    }
    return 0;
}
```

## 5.5 段完整判断函数 JudgeOneSectionOver() {#_5-5-段完整判断函数judgeonesectionover}

思路：nAddLength 是我们当前已拼接的段长度，如果等于 Section_Length + 3 那说明已经获取完整了。

段长 `Section_Length` 的长度是从 `Section_Length` 这个字段的下一个字段开始到 CRC（包含）结尾；

而加 3 字节是因为 `Section_Length` 是不包括前面的 `table_id`,`Section_syntax_indicator`, `private_indicator`, `Reserved`, `Section_length` 这些字段的，而 `nAddLength` 则是指拼接包的包长度，一般都是 `Section_Length + 3`

```C++
int JudgeOneSectionOver(TS_SECTION_HEAD SectionHead, int nAddLength)
{
    int nSectionLength = (int)(SectionHead.Section_Length + 3);    // 段长 = Section_Length + 3(前面的字节)
    if (nAddLength == nSectionLength)
    {
        return 1;    // 长度达到，则此段结束
    }
    return 0;        // 段由多个包组成
}
```

## 5.6 包复制到段缓存区函数 CopyBufferToSection() {#_5-6-包复制到段缓存区函数copybuffertosection}

思路：使用 memcpy 函数复制需要三个参数，分别是原地址，目的地址，长度。

目的地址为 `pucSectionBuffer + (*pnAlreadyAddSection)`，也就是段缓冲区内下一个可写入的位置。

原地址：pucPacketBuffer + nLoadBeginPosition 也就是包缓冲区有效载荷的开始地址

长度：nCopyLength 需要计算，一般情况下是 188 - nLoadBeginPosition，但是有一种情况例外。

也是我们需要特别注意的情况，就是当有效数据不够填充一个段，段填充机制起作用的时候，这时候我们要去掉填充区域，因为这个地方我们不需要。

```C++
void CopyBufferToSection(unsigned char *pucSectionBuffer, unsigned char *pucPacketBuffer, int *pnAlreadyAddSection, TS_SECTION_HEAD *pSectionHead, int nLoadBeginPosition)
{
    int nCopyLength = 0;    // 要复制的长度，初始化

    // 一个包的数据长度为188字节，剩余的为有效字节数据，从有效负载单元开始，录入信息数据
    nCopyLength = 188 - nLoadBeginPosition;

    // 如果加上这个包的载荷部分长度后，超过了段总长度
    if (((int) pSectionHead->Section_Length + 3) < (188 - nLoadBeginPosition) + (*pnAlreadyAddSection))
    {
        // 这里调整要复制的长度，以保证不超过段总长度
        nCopyLength = pSectionHead->Section_Length + 3 - (*pnAlreadyAddSection);
        // 注意，超出部分的数据可以不用拷贝，因为这部分数据并没有意义，即填充数据，没有实际内容
    }

    // 将源地址的数据拷贝到目标地址，长度为 nCopyLength
    // 这里是将有效负载数据从包缓冲区复制到段缓冲区，不需要考虑数据的顺序问题，因为段的数据结构只包含了包的有效载荷部分
    memcpy(pucSectionBuffer + (*pnAlreadyAddSection), pucPacketBuffer + nLoadBeginPosition, nCopyLength);

    // 更新已经拼接到段缓冲区的长度
    (*pnAlreadyAddSection) = (*pnAlreadyAddSection) + nCopyLength;
}
```

## 5.7 获取有效载荷位置函数 GetPayloadPosition() {#_5-7-❗获取有效载荷位置函数getpayloadposition}

思路：

先看 `adaptation_field_control`，确定有没有载荷以及载荷从哪里开始。对于携带 PSI 的包，如果 `payload_unit_start_indicator` 为 1，还应读取 `pointer_field` 来定位第一个新段的起点。

负载单元起始位置的判断和上面提到的**两个字段两个域**有关分别是：

检查载荷单元起始标识（`payload_unit_start_indicator`）和适配字段控制（`adaptation_field_control`）。

域：指针域 `pointer field`、适配域（`adaptation_field`）

以及还有适配域的第一个字节 `adaptation_field_length`

计算公式如下：

第一次计算：字段 Adaptation_Field_Control 对 PayloadPosition 的影响

| Adaptation_Field_Control | PayloadPosition  的值   |
| ------------------------ | ----------------------- |
| 0                        | 没有                    |
| 1                        | 4                       |
| 2                        | 没有                    |
| 3                        | 4 + 1 + PacketBuffer[4] |

Adaptation_Field_Control

- 为 0 和 2 时不需要计算；
- 为 1 时表示只有包头四字节，所以有效载荷从第五个字节开始；
- 为 3 时除了包头四字节还要加上一个字节的 `adaptation_field_length` 然后再加上 `adaptation_field_length` 的值也就是 `PacketBuffer[4]`（包的第五个字节）。

第二次计算：字段 Payload_Unit_Start_Indicator 对 PayloadPosition 的影响

| Payload_Unit_Start_Indicator | PayloadPosition 的值                                |
| ---------------------------- | --------------------------------------------------- |
| 0                            | PayloadPosition                                     |
| 1                            | PayloadPosition + PacketBuffer[PayloadPosition] + 1 |

这次计算在上一个计算之后，因为指针域在适配域之后，要计算完适配域才能得知指针域的位置。

为 0 表示没有指针域不需要更改 PayloadPosition 的值

为 1 表示有指针域，需要加上一个字节的指针域，再加上指针域里面的值（PacketBuffer[PayloadPosition]）

以下使用 `PayloadBeginPosition` 来表示负载单元起始位置，用 `tsPacket` 表示 TS 包数据

**adaption_field_control：**

| 值    | 结果                                                   |
| :---- | :----------------------------------------------------- |
| 00/10 | 无有效负载，不处理此 TS 包                               |
| 10    | 无调整字段，`PayloadBeginPosition` = 4                 |
| 11    | 有调整字段，`PayloadBeginPosition` = 4+1+`tsPacket[4]` |

**payload_unit_start_indicator:**

| 值   | 结果                                                         |
| :--- | :----------------------------------------------------------- |
| 0    | 无节目特定信息指针（pointer_field）                            |
| 1    | 有节目特定信息指针 ,`PayloadBeginPosition` = `PayloadBeginPosition` + `tsPacket[PayloadBeginPosition]`+1 |

因此我们的代码就可以简化成如下

```C++
int GetPayloadPosition(unsigned char *const tsPacket)
{
    int nLoadUnitBeginPositon = -1;         // 初始化
    T_TS_PACKET_HEADER tsPacketheader = {0}; // 初始化

    // 对包头解析，获取信息存储在包头结构体中
    ParseTsHeader(tsPacket, &tsPacketheader);
    switch (tsPacketheader.adaptation_field_control)
    {
    case 0:
        return -1;
        break;
    case 1:
        nLoadUnitBeginPositon = 4;
        break;
    case 2:
        return -1;
        break;
    case 3:
        nLoadUnitBeginPositon = 4 + 1 + tsPacket[4]; // 调整  第六个字节，数组下标5
        break;
    default:
        break;
    }

    if (tsPacketheader.playload_unit_start_indictor)
    {
        nLoadUnitBeginPositon = nLoadUnitBeginPositon + tsPacket[nLoadUnitBeginPositon] + 1;
    }
    return nLoadUnitBeginPositon; // 解析出了TS中有效负载的开始位置
}
```

## 5.8 段头解析函数 ParseSectionHead() {#_5-8-段头解析函数parsesectionhead}

思路：由于属于不同表的段的段头是相同的，因此可以用同一个函数直接解析。

```C++
void ParseSectionHead(TS_SECTION_HEAD *pSectionHead, unsigned char *pucPacketBuffer)
{
    int nPayloadPosition = -1;    // 有效负载位置初始化

    nPayloadPosition = GetPayloadPosition(pucPacketBuffer); // 获取有效负载开始位置

    // 解析Section头部字段
    pSectionHead->Table_Id = pucPacketBuffer[nPayloadPosition];
    pSectionHead->Section_Syntax_Indicator = pucPacketBuffer[1 + nPayloadPosition] >> 7;
    pSectionHead->Private_Indicator = (pucPacketBuffer[1 + nPayloadPosition] >> 6) & 0x1;
    pSectionHead->ReservedFirst = (pucPacketBuffer[1 + nPayloadPosition] >> 4) & 0x3;
    pSectionHead->Section_Length = (pucPacketBuffer[1 + nPayloadPosition] & 0xf) << 8 | pucPacketBuffer[2 + nPayloadPosition];
    pSectionHead->Transport_Stream_id = (pucPacketBuffer[3 + nPayloadPosition] << 8) | pucPacketBuffer[4 + nPayloadPosition];
    pSectionHead->ReservedSecond = pucPacketBuffer[5 + nPayloadPosition] >> 6;
    pSectionHead->Version_Number = (pucPacketBuffer[5 + nPayloadPosition] >> 1) & 0x1f;
    pSectionHead->Current_Next_Indicator = (pucPacketBuffer[5 + nPayloadPosition] << 7) >> 7;
    pSectionHead->Section_Number = pucPacketBuffer[6 + nPayloadPosition];
    pSectionHead->Last_Section_Number = pucPacketBuffer[7 + nPayloadPosition];
}
```

## 5.9 段复制到表缓存区函数 CopySectionToTable() {#_5-9-段复制到表缓存区函数copysectiontotable}

思路：这个函数的思路可以说和前面的 `CopyBufferToSection()` 一样一样的，只是具体的参数需要调整。

目的地址：TableBuffer + (*AlreadyAddTable)

原地址：SectionBuffer + 8

复制长度：nCopyLength = tsSectionHead.Section_Length - 5

这里就没有什么表填充机制了，段没了就是没了。

```C++
void CopySectionToTable(unsigned char *TableBuffer, unsigned char *SectionBuffer, int *AlreadyAddTable, TS_SECTION_HEAD tsSectionHead)
{
    int nCopyLength = tsSectionHead.Section_Length - 5; // 要复制的长度，即Section_length - 5，跳过段头的五个字节
    memcpy(TableBuffer + (*AlreadyAddTable), SectionBuffer + 8, nCopyLength); // 段头是八个字节，所以从第八个字节开始复制
    (*AlreadyAddTable) = (*AlreadyAddTable) + nCopyLength;
}
```

## 5.10 段输出函数 OutPutByTableID() {#_5-10-❗段输出函数outputbytableid}

思路：这虽然段头的内容大家都是一样的，但是到了数据部分还是有很多不同的，因此我根据 Table_Id 进行区分，不同的段使用不同的解析函数去解析输出。

```C++
void OutPutByTableID(unsigned char *SectionBuffer, unsigned int Table_Id, int Section_Number)
{
    if (Table_Id == TS_PAT_TABLE_ID)
    {
        printf("\nSection %d\n", Section_Number);
        ParseTsPat(SectionBuffer); // 解析PAT表数据
    }
    else if (Table_Id == TS_PMT_TABLE_ID)
    {
        printf("\nSection %d\n", Section_Number);
        ParseTsPmt(SectionBuffer); // 解析PMT表数据
    }
    else if (Table_Id == TS_NIT_TABLE_ID)
    {
        printf("\nSection %d\n", Section_Number);
        ParseTsNit(SectionBuffer); // 解析NIT表数据
    }
    else if (Table_Id == TS_CAT_TABLE_ID)
    {
        printf("\nSection %d\n", Section_Number);
        ParseTsCat(SectionBuffer); // 解析CAT表数据
    }
    else if (Table_Id == TS_SDT_TABLE_ID)
    {
        printf("\nSection %d\n", Section_Number);
        ParseTsSdt(SectionBuffer); // 解析SDT表数据
    }
    else if ((Table_Id == TS_EIT_TABLE_ID)
             ||(Table_Id == TS_EIT_TABLE_ID2)
             ||(Table_Id == TS_EIT_SCHEDULE_ID)
             ||(Table_Id == TS_EIT_SCHEDULE_ID2))
    {
        printf("\nSection %d\n", Section_Number);
        ParseTsEit(SectionBuffer); // 解析EIT表数据
    }
}
```
