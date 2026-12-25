---
sidebar: false
title: 关于本站
date: 2024-09-22
tags:
 - 其它
---

<style>
/* 文章元信息居中 */
.VPDoc .content-container .content .doc-box,
.VPDoc .content-container .content .doc-box > * {
  text-align: center;
  justify-content: center;
}

.about-container {
  --about-tint: color-mix(in srgb, var(--vp-c-brand-1) 8%, transparent);
  max-width: 800px;
  margin: 0 auto;
}

.profile-card,
.about-container .category-card,
.contact-section,
.hobby-item {
  background-color: var(--vp-c-bg-elv);
  border: 1px solid var(--vp-c-divider);
  border-radius: 18px;
}

.profile-card {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: clamp(20px, 4vw, 32px);
  background-image: radial-gradient(ellipse at top left, var(--about-tint), transparent 78%);
  border-radius: 24px;
}

.profile-avatar {
  width: 104px;
  height: 104px;
  flex-shrink: 0;
  border-radius: 50%;
  border: 3px solid var(--vp-c-bg-elv);
  box-shadow: 0 0 0 1px var(--vp-c-divider), 0 8px 24px var(--about-tint);
  object-fit: cover;
}

.about-container .profile-info h1 {
  margin: 0 0 8px;
  color: var(--vp-c-text-1);
  font-size: clamp(1.625rem, 4vw, 2rem);
  letter-spacing: -.035em;
  line-height: 1.25;
}

.profile-info .bio {
  color: var(--vp-c-text-2);
  margin: 0 0 16px 0;
  line-height: 1.75;
}

.tech-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tech-tag {
  padding: 4px 11px;
  border-radius: 20px;
  font-size: .8125rem;
  line-height: 1.5;
  background: var(--about-tint);
  color: var(--vp-c-brand-1);
}

.about-container .section-title {
  margin: 40px 0 16px;
  padding: 0;
  border: 0;
  font-size: 1.375rem;
  letter-spacing: -.025em;
}

.category-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 238px), 1fr));
  gap: 12px;
}

.about-container .category-card {
  padding: 20px;
  transition: color .2s, border-color .2s, box-shadow .25s;
  text-decoration: none;
  color: inherit;
}

.about-container .category-card:is(:hover, :focus-visible) {
  color: var(--vp-c-brand-1);
  border-color: color-mix(in srgb, var(--vp-c-brand-1) 35%, var(--vp-c-divider));
  box-shadow: 0 8px 24px var(--about-tint);
}

.category-card:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 3px;
}

.about-container .category-card h3 {
  margin: 0 0 6px;
  font-size: 1.125rem;
  color: inherit;
}

.about-container .category-card p {
  margin: 0;
  font-size: .875rem;
  line-height: 1.65;
  color: var(--vp-c-text-2);
}

.contact-section {
  padding: 16px 20px;
  overflow-wrap: anywhere;
}

.contact-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

/* 兴趣爱好样式 */
.hobby-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.hobby-item {
  padding: 16px;
  text-align: center;
}

.hobby-icon {
  font-size: 1.5rem;
  margin-bottom: 8px;
}

.hobby-name {
  font-size: 0.9rem;
  color: var(--vp-c-text-1);
}

.ending-quote {
  margin-top: 48px;
  padding: 24px;
  text-align: center;
  font-style: italic;
  color: var(--vp-c-text-2);
  border-top: 1px solid var(--vp-c-divider);
}

@media (max-width: 640px) {
  .profile-card {
    flex-direction: column;
    text-align: center;
  }

  .tech-tags {
    justify-content: center;
  }

  .hobby-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (prefers-reduced-motion: reduce) {
  .about-container .category-card {
    transition: none;
  }
}
</style>

<div class="about-container">

<div class="profile-card">
  <img class="profile-avatar" src="/touxiang.jpg" alt="苏柘" />
  <div class="profile-info">
    <h1>苏柘</h1>
    <p class="bio">01年生人，23年毕业，Android 开发工程师。专注于 Android 系统开发与应用开发，在代码的世界里探索、创造、成长。</p>
    <div class="tech-tags">
      <span class="tech-tag">Android</span>
      <span class="tech-tag">Kotlin</span>
      <span class="tech-tag">Java</span>
      <span class="tech-tag">Flutter</span>
      <span class="tech-tag">Jetpack Compose</span>
    </div>
  </div>
</div>

<h2 class="section-title">📚 关于本站</h2>

这是我的个人技术博客，主要记录 Android 开发过程中的学习笔记、技术探索和项目实践。希望这些内容能帮助到同样在技术道路上前行的你。

<h2 class="section-title">📊 博客统计</h2>

<BlogStats />

<h2 class="section-title">🗂️ 内容导航</h2>

<div class="category-grid">
  <a class="category-card" href="./android-app/">
    <h3>📱 Android 应用</h3>
    <p>入门基础、四大组件、Jetpack 架构组件</p>
  </a>

  <a class="category-card" href="./android-system/">
    <h3>⚙️ Android 系统</h3>
    <p>系统原理、系统定制、驱动开发</p>
  </a>

  <a class="category-card" href="./tech-notes/">
    <h3>📝 技术杂谈</h3>
    <p>编程语言、跨平台开发、项目实战、读书笔记</p>
  </a>

  <a class="category-card" href="./resources/">
    <h3>🛠️ 资源收藏</h3>
    <p>Git 使用技巧、AI 工具配置</p>
  </a>
</div>

<h2 class="section-title">📮 联系我</h2>

<div class="contact-section">
  <div class="contact-item">
    <span>📧</span>
    <span>邮箱：2212294193@qq.com</span>
  </div>
</div>

<h2 class="section-title">🎯 兴趣爱好</h2>

<div class="hobby-grid">
  <div class="hobby-item">
    <div class="hobby-icon">🎮</div>
    <div class="hobby-name">游戏</div>
  </div>
  <div class="hobby-item">
    <div class="hobby-icon">📚</div>
    <div class="hobby-name">阅读</div>
  </div>
  <div class="hobby-item">
    <div class="hobby-icon">🎬</div>
    <div class="hobby-name">电影</div>
  </div>
  <div class="hobby-item">
    <div class="hobby-icon">🎵</div>
    <div class="hobby-name">音乐</div>
  </div>
  <div class="hobby-item">
    <div class="hobby-icon">✈️</div>
    <div class="hobby-name">旅行</div>
  </div>
  <div class="hobby-item">
    <div class="hobby-icon">🤖</div>
    <div class="hobby-name">折腾新技术</div>
  </div>
</div>

<div class="ending-quote">
  "当 AI 浪潮奔涌而来，唯有拥抱变革者，方能驾驭时代的风帆，驶向星辰大海。"
</div>

</div>
