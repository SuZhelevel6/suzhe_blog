---
title: 网络访问与数据解析
description: 学习 WebView、HTTP 请求以及响应数据的解析。
date: 2025-12-14T14:43:16+08:00
book: /android-app/basics/第一行代码Android笔记
chapter: 7
---

# 网络访问与数据解析 {#第七章-多媒体}

读网络请求的代码时，不妨先选一个具体目标。比如列表中的一张封面图从哪里来，下载失败时显示什么，滚动以后还需不需要继续加载？

## 从网页到数据请求 {#第八章-网络技术}

本章主要会讲述如何在手机端使用 HTTP 协议和服务器端进行网络交互，并对服务器返回的数据进行解析，这也是 Android 中最常使用到的网络技术。

## 1. WebView 的用法 {#_1-webview的用法}

比如说，要求在应用程序里展示一些网页。加载和显示网页通常都是浏览器的任务，但是需求里又明确指出，不允许打开系统浏览器，而我们当然也不可能自己去编写一个浏览器出来，这时应该怎么办呢？

Android 早就已经考虑到了，并提供了一个 WebView 控件，借助它就可以在自己的应用程序里嵌入一个浏览器，从而非常轻松地展示各种各样的网页。

## 2. 使用 HTTP 协议访问网络 {#_2-使用http协议访问网络}

如果说真的要去深入分析 HTTP 协议，可能需要花费整整一本书的篇幅。这里你只需要稍微了解一些就足够了，它的工作原理特别简单，就是客户端向服务器发出一条 HTTP 请求，服务器收到请求之后会返回一些数据给客户端，然后客户端再对这些数据进行解析和处理就可以了。

比如，上一节中使用到的 WebView 控件，其实也就是我们向服务器发起了一条 HTTP 请求，接着服务器分析出我们想要访问的页面，于是会把该网页的 HTML 代码进行返回，然后 WebView 再调用手机浏览器的内核对返回的 HTML 代码进行解析，最终将页面展示出来。

简单来说，WebView 已经在后台帮我们处理好了发送 HTTP 请求、接收服务响应、解析返回数据，以及最终的页面展示这几步工作，不过由于它封装得实在是太好了，反而使得我们不能那么直观地看出 HTTP 协议到底是如何工作的。

因此，接下来就让我们通过手动发送 HTTP 请求的方式，来更加深入地理解一下这个过程。

## 2.1 使用 OkHttp {#_2-1-使用okhttp}

OkHttp 是由鼎鼎大名的 Square 公司开发的，这个公司在开源事业上面贡献良多，除了 OkHttp 之外，还开发了像 Picasso、Retrofit 等著名的开源项目。

OkHttp 不仅在接口封装上面做得简单易用，就连在底层实现上也是自成一派，比起原生的 HttpURLConnection，可以说是有过之而无不及，现在已经成了广大 Android 开发者首选的网络通信库。

1. 在使用 OkHttp 之前，我们需要先在项目中添加 OkHttp 库的依赖。编辑 app/build.gradle 文件，在 dependencies 闭包中添加如下内容：

```XML
    dependencies {
       implementation("com.squareup.okhttp3:okhttp:4.9.3")
    }
```

添加上述依赖会自动下载两个库，一个是 OkHttp 库，一个是 Okio 库，后者是前者的通信基础。

1. 下面我们来看一下 OkHttp 的具体用法，首先需要创建一个 OkHttpClient 的实例，如下所示：

```java
OkHttpClient client = new OkHttpClient();
```

1. 接下来，如果想要发起一条 HTTP 请求，就需要创建一个 Request 对象：

```java
Request request = new Request.Builder().build();
```

1. 当然，上述代码只是创建了一个空的 Request 对象，并没有什么实际作用，我们可以在最终的 `build()` 方法之前连缀很多其他方法来丰富这个 Request 对象。比如可以通过 `url()` 方法来设置目标的网络地址，如下所示：

```java
Request request = new Request.Builder()
      .url("https://www.baidu.com")
      .build();
```

1. 之后，调用 OkHttpClient 的 `newCall()` 方法来创建一个 Call 对象，并调用它的 `execute()` 方法来发送请求并获取服务器返回的数据，写法如下：

```java
Response response = client.newCall(request).execute();
```

1. 其中，Response 对象就是服务器返回的数据了，我们可以使用如下写法来得到返回的具体内容：

```java
String responseData = response.body().string();
```

1. 如果是发起一条 POST 请求会比 GET 请求稍微复杂一点，我们需要先构建出一个 RequestBody 对象来存放待提交的参数，如下所示：

```java
RequestBody requestBody = new FormBody.Builder()
      .add("query","Android")
      .add("page","1")
      .build();
```

1. 然后，在 Request.Builder 中调用一下 `post()` 方法，并将 RequestBody 对象传入：

```Plain
Request request = new Request.Builder()
      .url("https://api.example.com/search")
      .post(requestBody)
      .build();
```

1. 接下来的操作就和 GET 请求一样了，调用 `execute()` 方法来发送请求并获取服务器返回的数据即可。

我们先把 NetworkTest 这个项目改用 OkHttp 的方式再实现一遍。由于布局部分完全不用改动，所以现在直接修改 MainActivity 中的代码，如下所示：

```java
public class MainActivity extends AppCompatActivity implements View.OnClickListener {
    ...
    @Overridepublic void onClick(View view) {
        if (view.getId() == R.id.send_request) {
            //sendRequestWithHttpURLConnection();
            sendRequestWithOkHttp();
        }
    }

    private void sendRequestWithOkHttp() {
        new Thread(new Runnable() {
            @Overridepublic void run() {
                try {
                    OkHttpClient client = new OkHttpClient();
                    Request request = new Request.Builder()
                            .url("https://www.baidu.com")
                            .build();
                    Response response = client.newCall(request).execute();
                    String responseData = response.body().string();
                    showResponse(responseData);
                } catch (Exception e) {
                    e.printStackTrace();
                }
            }
        }).start();
    }
        ...
}
```

- 这里并没有做太多的改动，只是添加了一个 `sendRequestWithOkHttp()` 方法，并在 Send Request 按钮的点击事件里去调用这个方法。在这个方法中同样还是先开启了一个子线程，然后在子线程里使用 OkHttp 发出一条 HTTP 请求，请求的目标地址还是百度的首页，OkHttp 的用法也正如前面所介绍的一样。
- 最后仍然还是调用了 `showResponse()` 方法来将服务器返回的数据显示到界面上。重新运行一下程序了。点击 SendRequest 按钮后，测试结果 OK，由此证明，使用 OkHttp 来发送 HTTP 请求的功能也已经成功实现了。

## 3. 解析 XML 格式数据 {#_3-解析xml格式数据}

通常情况下，每个需要访问网络的应用程序都会有一个自己的服务器，我们可以向服务器提交数据，也可以从服务器上获取数据。

不过这个时候就出现了一个问题，这些数据到底要以什么样的格式在网络上传输呢？随便传递一段文本肯定是不行的，因为另一方根本就不会知道这段文本的用途是什么。

因此，一般我们都会在网络上传输一些格式化后的数据，这种数据会有一定的结构规格和语义，当另一方收到数据消息之后就可以按照相同的结构规格进行解析，从而取出他想要的那部分内容。

在网络上传输数据时最常用的格式有两种：XML 和 JSON，下面我们就来一个一个地进行学习，本节首先学习一下如何解析 XML 格式的数据。

解析 XML 格式的数据其实也有挺多种方式的，本节中我们学习比较常用的两种，Pull 解析和 SAX 解析。

### 3.1 Pull 解析方式 {#_3-1-pull解析方式}

1. 修改 MainActivity 中的代码

### 3.2 SAX 解析方式 {#_3-2-sax解析方式}

Pull 解析方式虽然非常好用，但它并不是我们唯一的选择。SAX 解析也是一种特别常用的 XML 解析方式，虽然它的用法比 Pull 解析要复杂一些，但在语义方面会更加清楚。通常情况下我们都会新建一个类继承自 DefaultHandler，并重写父类的 5 个方法

## 4. 解析 JSON 格式数据 {#_4-解析json格式数据}

比起 XML, JSON 的主要优势在于它的体积更小，在网络上传输的时候可以更省流量。但缺点在于，它的语义性较差，看起来不如 XML 直观。

JSON 格式的内容：

```java
[{"id":"5","version":"5.5","name":"Clash of Clans"},
 {"id":"6","version":"7.0","name":"Boom Beach"},
 {"id":"7","version":"3.5","name":"Clash Royale"}]
```

这个 JSON 数组包含三个对象，每个对象都有 `id`、`version` 和 `name` 三个字段。

### 4.1 使用 JSONObject {#_4-1-使用jsonobject}

类似地，解析 JSON 数据也有很多种方法，可以使用官方提供的 JSONObject，也可以使用谷歌的开源库 GSON。另外，一些第三方的开源库如 Jackson、FastJSON 等也非常不错。

### 4.2 使用 GSON {#_4-2-使用gson}

如果你认为使用 JSONObject 来解析 JSON 数据已经非常简单了，那你就太容易满足了。谷歌提供的 GSON 开源库（[Gson 项目主页](https://github.com/google/gson/)）可以让解析 JSON 数据的工作简单到让你不敢想象的地步，那我们肯定是不能错过这个学习机会的。

不过 GSON 并没有被添加到 Android 官方的 API 中，因此如果想要使用这个功能的话，就必须要在项目中添加 GSON 库的依赖。编辑 app/build.gradle 文件，在 dependencies 闭包中添加如下内容：

```XML
dependencies {
  implementation 'com.google.code.gson:gson:2.9.0'
}
```

那么，GSON 库究竟是神奇在哪里呢？其实它主要就是可以将一段 JSON 格式的字符串自动映射成一个对象，从而不需要我们再手动去编写代码进行解析了。比如说一段 JSON 格式的数据如下所示：

```XML
{"name":"Tom","age":20}
```

那我们就可以定义一个 Person 类，并加入 name 和 age 这两个字段，然后只需简单地调用如下代码就可以将 JSON 数据自动解析成一个 Person 对象了：

```java
Gson gson = new Gson();
Person person = gson.fromJson(jsonData,Person.class);
```

如果需要解析的是一段 JSON 数组会稍微麻烦一点，我们需要借助 TypeToken 将期望解析成的数据类型传入到 `fromJson()` 方法中，如下所示：

```java
List<Person> appList = gson.fromJson(gsonData,new TypeToken<List<Person>>(){}.getType());
```
