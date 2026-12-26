---
title: 解析 TS 包头
description: 检查同步字节、分组标识、适配字段和载荷位置。
date: 2025-12-14T14:43:16+08:00
book: /tech-notes/projects/TS码流解析工具
chapter: 4
---

# 解析 TS 包头 {#第四章-ts数据包的解析}

先在[逐字节实验](../TS码流解析工具.md#lab)里点一下偏移 0、1、2。同步字节帮我们找包的边界，PID 用来区分不同的数据流。

读取文件时，这里依次做四件事。

1. 打开文件并取得文件句柄。
2. **判断包长**。本例处理 188 和 204 字节两种输入。先检查同步字节 `0x47` 的间隔，再决定每次读取多少字节。
3. 按确定的长度读取数据，检查这次是否读到了完整的包。
4. 解析包头并定位有效载荷。

代码中可以用枚举区分不同的返回结果。对于反复定位的开销，先测量 `fseek()` 的调用次数，再考虑改成顺序读取。

## 4.1 TS 流读取 {#_4-1-ts流读取}

代码位置：Ts_Read_Main.c

对于文件的读取非常简单，只需要通过 fopen（）函数来打开 TS 文件，并保存文件流指针就可以了。

### 4.1.1 主要代码

```C++
    // 打开传入的TS文件，读取文件内容进行解析。如果打开文件失败，则输出错误信息并返回 -1。
    fp = fopen("E:\\homework\\Streams\\1.ts", "rb");
    if (!fp)
    {
        printf("open file error!\n");
        return -1;
    }
    else
    {
        printf("open file success!\n");
    }
    ...
    ...
    ...
    // 完成后关闭文件
    fclose(fp);
```

### 4.1.2 注意点和改进

1. 文件路径：这里我将打开的文件路径直接写死了，方便我进行调试。但是，如果你想读取不同的文件，考虑将文件路径作为参数传递给函数或程序，使其更加灵活。比如以下方式：

```C++
int main(int argc, char *argv[]) {
    if (argc < 2) {
        printf("用法：%s <文件名>\n", argv[0]);
        return -1;
    }

    // 打开TS文件进行读取
    FILE* fp = fopen(argv[1], "rb");
    if (!fp) {
        printf("错误：无法打开文件 '%s'\n", argv[1]);
        return -1;
    } else {
        printf("文件 '%s' 打开成功！\n", argv[1]);
    }

    // 在这里进行文件处理和其他操作
```

1. 资源清理：在完成文件处理后，别忘了使用 `fclose(fp)` 关闭文件，以正确释放资源。

## 4.2 TS 包长解析细节 {#_4-2-ts包长解析❗细节}

代码位置：Parse_Ts_Packet_Length.c

函数名：TS 包头长度判断函数

功能：判断 TS 包头长度是否等于传入的 PackageLength 的值

参数：fp：TS 流文件指针

​         PackageLength：TS 包长度

返回值：1：TS 包头长度正确

![相邻两个同步字节之间相隔 188 字节](../TS码流解析工具.assets/image-20240925164351180.png)

### 4.2.1 主要思路

1. 读取第一个字节：从文件流 `fp` 中读取第一个字节 `BeginByte`，这个字节是 TS 数据包的起始字节，其值为 `0x47`。
2. 条件判断——检查是否读到文件末尾：如果文件已经结束，即 `feof(fp)` 返回真，则说明文件已经读取完毕，输出错误信息 "TS file is over" 并返回 -1。
3. 条件判断——检查起始位：判断读取到的 `BeginByte` 是否等于 `0x47`。如果不等于，说明文件头错误，输出错误信息 "TS file is error" 并返回 -1。如果第一个字节 `BeginByte` 等于 `0x47`，则表示找到了一个 TS 数据包的起始位。接下来，使用一个循环迭代读取 **10 个**TS 数据包的数据头。来检查这个 TS 流的包长是不是等于 `PackageLength` 的值。之所以循环十次是为了保险起见，避免偶然误差。
4. 指针移动——判断下个包头：在每次迭代中，**通过** **`fseek`** **将文件指针定位到下一个 TS 包头的位置**（因为该函数的作用是将指针往后移动以略过 `PackageLength - 1` 的长度）。这里使用 `PackageLength - 1` 来定位下一个 TS 包头的原因是，由于前面已经使用过 `fgetc` 函数，而该函数调用后光标会后移一个字节。所以需要将文件指针向前移动 `PackageLength - 1` 个字节，以保证下一次 `fgetc` 读取的是下一个 TS 数据包的起始字节。
5. 条件判断——增加容错：如果 `fseek` 函数返回值为 -1，表示读不到下一个包头，输出错误信息 "TS file is error" 并返回 -1。
6. 条件判断——是否结束：在每次迭代中，还会检查文件是否已经结束。如果文件已经结束，输出错误信息 "TS file is over" 并返回 -1。
7. 读取字节：接着读取下一个 TS 数据包的第一个字节 `NextByte`，然后判断其是否等于 `0x47`，如果不等于，说明下一个 TS 包头错误，输出错误信息 "not 0x47" 并返回 -1。
8. 如果上述循环顺利执行了 10 次，以上错误都没有发生，说明读取了 10 个 TS 包头长度都是 `PackageLength`，此时返回 1。

### 4.2.2 主要代码

```C
int JudgePacketLength(FILE *fp, int PackageLength)
{
    int BeginByte = fgetc(fp); // 读取TS包头的第一个字节

    if (feof(fp)) // 检查是否到达文件末尾
    {
        perror("TS file is over");
        return -1;
    }

    if (BeginByte == 0x47) // 判断是否以0x47为起始位
    {
        int i;
        int NextByte = 0;

        for (i = 0; i < 10; i++) // 迭代读取10个TS包的数据头
        {
            /*
            这里之所以是PackageLength-1是因为fgetc调用完之后，光标会后移一个字节，
            因此需要在fseek的位置上减去1，保证下一次fgetc读取到的是下一个TS包头的第一个字节。
            */
            if (-1 == fseek(fp, PackageLength - 1, SEEK_CUR)) // 将文件指针定位到下一个TS包头的位置
            {
                perror("TS file is error");
                return -1;
            }

            if (feof(fp)) // 如果文件结束，返回-1
            {
                perror("TS file is over");
                return -1;
            }

            NextByte = fgetc(fp); // 读取下一个TS包头的第一个字节
            if (0x47 != NextByte) // 判断下一个TS包是否以0x47为起始位
            {
                perror("not 0x47");
                return -1;
            }
        }

        return 1; // 读取了10个TS包头，返回1，表示上面的都没报错，这十个数据包的长度都是188字节

    }
    else // TS包头的第一个字节不是0x47，出现错误
    {
        perror("TS file is error");
        return -1;
    }
}
```

### 4.2.3 注意点和改进改进 {#_4-2-3-注意点和改进❗改进}

1. 在函数开始处，对 `fp` 参数进行非空检查。我们在主函数中就对文件指针进行了非空检查，如果你没有做。那么最好在开始时检查输入的文件指针是否为空，以避免在使用文件指针前产生错误。
2. **减少循环中的重复定位。** 对大文件，可先用 `ftell` 记录起始位置，再按包长顺序读取。只有需要跳转或回退时才调用 `fseek`。
3. **函数返回值可以改进**，当前函数使用 -1 表示出错，而使用 1 表示数据包长度正确。这样的返回值设计不够直观。可以考虑使用**枚举类型**来表示不同的返回情况，比如定义一个 `enum` 来表示文件读取的不同状态，例如：`typedef enum { FILE_ERROR = -1, FILE_OK = 0, FILE_PACKET_CORRECT = 1 } FileStatus;`。这样可以使得函数的返回值更加清晰和易读。
4. 函数中的魔法数值（在代码中出现的未经解释或命名的常数值）可以使用常量或宏来定义，例如对于 `0x47` 和 `10` 这样的数字可以定义为常量或宏，增加代码的可读性和可维护性。
5. 如果不足 10 个完整包，不能按完整样本继续处理。检查每次读取 `NextByte` 的返回值，明确区分数据不足与同步失败。
6. 对于文件操作的错误处理，可以使用 `perror` 来输出系统错误信息，但也可以自定义更具体的错误信息，帮助调用者更好地理解错误原因。如下：

错误信息改进：

```C
typedef enum {
    FILE_OK = 0,            // 文件正确，数据包长度正确
    FILE_ERROR_BEGINBYTE,   // 文件头错误，第一个字节不是0x47
    FILE_ERROR_FSEEK,       // 文件定位错误
    FILE_ERROR_NEXTBYTE,    // 下一个TS包头错误，不是0x47
    FILE_ERROR_EOF          // 文件已结束，数据包数量不足
} FileStatus;
----------------------------------------------------------
if (feof(fp)) // 检查是否到达文件末尾
    {
        sprintf(errMsg, "TS file is over");
        return FILE_ERROR_EOF;
    }
```

**对于 fseek 的性能问题可以使用偏移量来定位，这里展示别人的代码：**

```C++
int GetTSParsePacketLength(FILE *pfTSFile, int *pnTSPosition)
{
    int nPacketFirstByte = 0;   // 后面判断第一个字节是不是0x47，是的话就是一个包的开头
    while(!feof(pfTSFile))
    {
        // 循环直到文件结尾结束
        nPacketFirstByte = fgetc(pfTSFile); // 读取一个字节后，光标位置后移一个字节

        // printf ("%d\n", (*pnTSPosition));
        // 如果是0x47的话，找偏移188 204 后的是不是0x47
        if (0x47 == nPacketFirstByte)
        {
            // 长度188或者是204
            if (PACKET_LENGTH_188 == JudgePacketLength188Or204(pfTSFile, (*pnTSPosition), PACKET_LENGTH_188))
            {
                return PACKET_LENGTH_188;
            }
            if (PACKET_LENGTH_204 == JudgePacketLength188Or204(pfTSFile, (*pnTSPosition), PACKET_LENGTH_204))
            {
                return PACKET_LENGTH_204;
            }
        } // 外层if结束

        // fgetc 调用完之后，光标会后移一个字节
        // 如果改变偏移量不成功，报错提醒(SEEK_SET 文件头)
        (*pnTSPosition)++;
        // 其实也是为了重新定位 调用判断函数前的文件位置
        if (-1 == fseek(pfTSFile, (*pnTSPosition) , SEEK_SET))
        {
            perror("TS file is error");
        }
    } //while循环结束
    // 如果到了文件结束，还没有找到，说明这不是TS
    perror("the file is not TS");
    return -1;
}
```

## 4.3 TS 包数据读取 {#_4-3-ts包数据读取}

读取 TS 包的逻辑也很简单

```C
// 读取一个TS包
        if (MAX_TS_PACKET_LEN != fread(tsPacket, 1, PackageLength, fp))
        {
            break;
        }
```

这里只是简单的用 `fread` 函数读取了一个 `PackageLength` 长度的数据包而已。

## 4.4 TS 包头解析 {#_4-4-ts包头解析}

代码位置：Parse_Ts_Header.c

函数名：TS 头解析函数

函数介绍：解析 TS 包头信息，将解析结果存储在指定的结构体中

输入参数：headerData：指向 TS 包头数据的指针，tsPacketHeader：指向 T_TS_PACKET_HEADER 结构体的指针

输出参数：无

返回值：void

### 4.4.1 主要思路

这个思路可以说是非常简单，有手就行

1. 定义一个结构体 `T_TS_PACKET_HEADER tsHeader` 用来存储解析的 TS 包头信息，并初始化结构体为零。
2. 使用指针 `data` 保存对传入的 TS 包头数据的引用，以便在函数内部对数据进行操作时不会影响到传入的原始数据。
3. 解析 TS 包头的各个字段，将解析结果存储到 `tsHeader` 结构体中：
   1. `tsHeader.sync_byte`：同步字节。
   2. `tsHeader.transport_error_indictor`：传输错误指示符。
   3. `tsHeader.playload_unit_start_indictor`：负载单元起始指示符。
   4. `tsHeader.transport_priority`：传输优先级。
   5. `tsHeader.pid`：包标识符，用于标识不同的数据包。
   6. `tsHeader.transport_scrambling_control`：传输加扰控制。
   7. `tsHeader.adaptation_field_control`：自适应域控制。
   8. `tsHeader.continuity_counter`：连续计数器。
4. 将解析得到的 TS 包头信息复制到外部传入的 `tsPacketHeader` 所指向的内存区域中，使得外部代码可以直接使用这些信息。
5. 可选步骤：根据宏定义 `PRINTF_DEBUG_TSpacket` 的开启与否，选择是否打印调试信息。如果打印调试信息，将会按照特定格式打印 TS 包头的各个字段。

函数的输入参数为指向 TS 包头数据的指针 `headerData` 和指向 `T_TS_PACKET_HEADER` 结构体的指针 `tsPacketHeader`。输出参数为无，因为解析结果已经存储在 `tsPacketHeader` 结构体中，外部可以直接读取。

### 4.4.2 主要代码

```C++
void ParseTsHeader(unsigned char* const headerData, T_TS_PACKET_HEADER *tsPacketHeader)
{
    static int tsPacketNum = 0;
    int offset = 0;
    unsigned char *data = NULL;

    // 定义结构体 tsHeader 用来存储解析的TS包头信息
    T_TS_PACKET_HEADER tsHeader = {0};

    // 初始化结构体 tsHeader
    memset(&tsHeader, 0x0, sizeof(tsHeader));

    /*
    使用 data = headerData; 是为了保留对原始数据的引用，同时在函数内部方便使用 data 进行操作。这样做在函数中对数据进行解析时，不会影响到传入的原始数据。
    */
    data = headerData;

    // 以下代码是对TS头的数据解析，解析的数据存在结构体 tsHeader 中
    tsHeader.sync_byte = data[0];
    tsHeader.transport_error_indictor = ((data[1]>>7) & 0x1);
    tsHeader.playload_unit_start_indictor = ((data[1]>>6) & 0x1);
    tsHeader.transport_priority = ((data[1]>>5) & 0x1);
    tsHeader.pid = (((data[1] & 0x1f) << 8) | data[2]);
    tsHeader.transport_scrambling_control = ((data[3]>>6) & 0x3);
    tsHeader.adaptation_field_control = ((data[3]>>4) & 0x3);
    tsHeader.continuity_counter = data[3] & 0xf;

    /*
    下一行代码的作用是将结构体 tsHeader 的数据复制到 tsPacketHeader 所指向的内存区域中。
    由于 tsHeader 和 tsPacketHeader 都是指向结构体的指针，通过 memcpy 函数可以将 tsHeader 的内容复制到 tsPacketHeader 指向的结构体中，实现数据的拷贝。
    这样做的目的是将解析得到的 TS 包头信息复制到外部传入的结构体中，使得外部代码可以直接使用这些信息。
    */
    memcpy(tsPacketHeader, &tsHeader, sizeof(tsHeader));

    // 这里是打印TS包头信息，可以在编译时选择是否打印调试信息。
    #ifdef PRINTF_DEBUG_TSpacket
        offset = tsPacketNum * MAX_TS_PACKET_LEN;

        switch (tsHeader.adaptation_field_control)
        {
            case 1:
                if (tsHeader.playload_unit_start_indictor)
                {
                    printf("0x%08x Transport Packet{PID = 0x%x, Payload = YES(%d), Counter = %d, Start indicactor}\n",
                            offset, tsHeader.pid, MAX_TS_PACKET_LEN - 4, tsHeader.continuity_counter);
                }
                else
                {
                    printf("0x%08x Transport Packet{PID = 0x%x, Payload = YES(%d), Counter = %d}\n",
                            offset, tsHeader.pid, MAX_TS_PACKET_LEN - 4, tsHeader.continuity_counter);
                }

                break;

            case 2:
                if (tsHeader.playload_unit_start_indictor)
                {
                    printf("0x%08x Transport Packet{PID = 0x%x, Payload = NO, Counter = %d, Start indicactor}\n",
                            offset, tsHeader.pid, tsHeader.continuity_counter);
                }
                else
                {
                    printf("0x%08x Transport Packet{PID = 0x%x, Payload = NO, Counter = %d}\n",
                            offset, tsHeader.pid, tsHeader.continuity_counter);
                }

                break;

            case 3:
                if (tsHeader.playload_unit_start_indictor)
                {
                    printf("0x%08x Transport Packet{PID = 0x%x, Payload = YES(%d), Counter = %d, Start indicactor}\n",
                            offset, tsHeader.pid, MAX_TS_PACKET_LEN - 4 - 1 - data[4], tsHeader.continuity_counter);
                }
                else
                {
                    printf("0x%08x Transport Packet{PID = 0x%x, Payload = YES(%d), Counter = %d}\n",
                            offset, tsHeader.pid, MAX_TS_PACKET_LEN - 4 - 1 - data[4], tsHeader.continuity_counter);
                }

                break;

            default:
                break;
        }

        tsPacketNum++;
    #endif

}
```

### 4.2.3 注意点和改进改进 {#_4-2-3-注意点和改进❗改进-1}

宏定义：宏定义 `#ifdef PRINTF_DEBUG_TSpacket` 是一个可选的调试宏，用于控制是否打印调试信息。目前这个宏只在函数内部使用，并没有在函数外部定义。

由于我们希望在函数外部控制是否打印调试信息，所以必须将该宏定义移到头文件 `constants.h` 中，并准确引用这个头文件。

## 4.5 小结

至此我们拿到了 TS 流中的一个数据包保存在 `tsPacket` 中，还拿到了这个包的包头部分信息保存在 `tsPacketHeader` 中。不过这仅仅是解析路上最最基础的一小步罢了，后面的内容还有很多很多。

注意，这一部分我们并没有去涉及 TS 包有效载荷部分的解析，这是因为有效载荷部分的内容随着 TS 包的类型而变化，并且解析部分的代码并不在这一块儿，所以我这里没有提及。这一部分的内容在下一章 **第五章 段（Section）的获取**中。
