---
title: 从 Section 还原完整的表
description: 按段号收集和排序，处理重复到达的分段。
date: 2025-12-14T14:43:16+08:00
book: /tech-notes/projects/TS码流解析工具
chapter: 6
---

# 从 Section 还原完整的表 {#第六章-表-table-的获取}

## 6.1 表的获取思路

思路：获取表的函数就是按照指定的 PID 和表 ID 获取所有相关段，并将它们组装成一个完整的表。这里的主要重点就在于对一张表中的段是否全部获取到的判断上，以及当该段为首段和非首段时需要采取不同的处理。

1. 初始化：在开始时，函数初始化了一些变量，包括标志 `allSectionsComplete`，用于判断所有段是否都已获取，以及创建用于存储段数据的 `SectionBuffer` 数组。
2. 获取段数据：使用一个循环来连续获取段数据，函数调用了 `GetSection` 函数，该函数负责从文件中读取并解析一个段的数据，并将解析得到的段头信息存储在 `tsSectionHead` 中。
3. 处理段数据：在获取到一个段的数据后，函数判断是否已经获取过这个段，如果已经获取则跳过。然后，根据获取的段数，决定是将该段数据直接作为表数据，还是将多个段数据组装成一个完整的表。
4. 组装表数据：如果只有一个段，将其数据直接拷贝到 `TableBuffer` 中，然后将标志 `allSectionsComplete` 设置为 1，表示所有段已获取。如果有多个段，函数会依次将每个段的数据拷贝到 `TableBuffer` 中，并记录哪些段已经获取，以及已经拼接的表长度。
5. 检查是否完成：在组装表数据的过程中，函数会检查是否所有段都已经获取。如果是，则将标志 `allSectionsComplete` 设置为 1，表示所有段已获取。
6. 释放内存：函数结束时会释放之前分配的内存，包括 `SectionBuffer` 和 `SectionGet`。

## 6.2 主要代码

```C++
int GetTable(FILE *fp, unsigned char *TableBuffer, unsigned int PID, unsigned int Table_Id, int PackageLength)
{
    int allSectionsComplete = 0; // 假设所有段都已获取

    // SectionBuffer数组用于保存一个section的数据，初始化的同时分配了内存
    unsigned char *SectionBuffer = (unsigned char *)malloc(sizeof(unsigned char) * MAX_SECTION_LENGTH);

    // 先把Section数组填充满0
    memset(SectionBuffer, 0, sizeof(unsigned char) * MAX_SECTION_LENGTH);

    TS_SECTION_HEAD tsSectionHead = {0};
    TS_SECTION_HEAD tsTableHead = {0};
    int count = 0;
    int flag = 0;
    int IsGetOneSection = 0;
    int *SectionGet;

    while (!allSectionsComplete)
    {
        flag = GetSection(fp, TableBuffer, PID, Table_Id, PackageLength, SectionBuffer, &tsSectionHead);

        if (IsGetOneSection == 0)
        {
            count = tsSectionHead.Last_Section_Number + 1;
            // 使用 malloc 分配内存空间
            SectionGet = (int *)malloc(count * sizeof(int));

            // 初始化数组，将所有元素设置为0表示未获取到任何段
            memset(SectionGet, 0, count * sizeof(int));
        }

        // 判断是不是已经获取的Section
        if (SectionGet[tsSectionHead.Section_Number] == 1)
        {
            continue;
        }

        if (count == 1) // 只有一个段
        {
            tsTableHead = tsSectionHead;
            memcpy(TableBuffer, SectionBuffer, tsSectionHead.Section_Length + 3);
            allSectionsComplete = 1;
            OutPutByTableID(SectionBuffer, Table_Id, tsSectionHead.Section_Number);
        }
        else if (count > 1) // 不止一个段
        {
            int AlreadyAddTable = 0;

            // 先把段头拿过来当表头
            tsTableHead = tsSectionHead;
            AlreadyAddTable += 8;

            CopySectionToTable(TableBuffer, SectionBuffer, &AlreadyAddTable, tsSectionHead);
            SectionGet[tsSectionHead.Section_Number] = 1;
            OutPutByTableID(SectionBuffer, Table_Id, tsSectionHead.Section_Number);
            IsGetOneSection = 1;

            // 判断所有的Section是否都获取完毕
            for (size_t i = 0; i < count - 1; i++)
            {
                if (SectionGet[i] == 0) // 有段没有被获取
                {
                    allSectionsComplete = 0; // 设置标志为假
                    break; // 提前结束循环
                }
                allSectionsComplete = 1;
            }
        }
    }

    free(SectionBuffer);
    free(SectionGet);

    return 1;
}
```
