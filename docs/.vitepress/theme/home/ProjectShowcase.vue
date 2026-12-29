<script setup lang="ts">
import { pageLink } from './articles'
import handoff from '../../../ai/android-dev-lessons.assets/handoff.webp'

const profile = 'https://github.com/SuZhelevel6'
const projects = [
  {
    id: 'android-dev-lessons',
    name: 'Android Dev Lessons',
    category: 'Android · Agent Skill',
    description: '在 Cursor 和 Codex 间复用项目约定，核对回归测试范围。',
    route: '/ai/android-dev-lessons',
    label: '阅读开发实践',
    open: true,
  },
  {
    id: 'repo-behavior-map',
    name: 'Repo Behavior Map',
    category: '源码分析',
    description: '从源码还原交互图，追踪取消、超时和重试的每一步。',
    route: '/ai/repo-behavior-map',
    label: '试走借阅流程',
    open: false,
  },
  {
    id: 'aether',
    name: 'Aether',
    category: '任务交接',
    description: '通过 MCP 交接任务进度、排查依据和已排除的方案。',
    route: '/ai/aether',
    label: '阅读开发实践',
    open: false,
  },
]
</script>

<template>
  <section id="projects" class="projects" aria-labelledby="project-title">
    <div class="listtop">
      <h2 id="project-title">项目精选</h2>
      <a :href="profile" target="_blank" rel="noopener noreferrer">
        GitHub 主页 <svg class="icon" aria-hidden="true"><use href="#sz-up-right" /></svg>
      </a>
    </div>
    <div class="shelf">
      <article v-for="p in projects" :key="p.id" :class="['project', p.id]">
        <div class="copy">
          <div class="kind">
            <svg v-if="p.open" viewBox="0 0 14 18" width="12" height="15" aria-hidden="true">
              <path fill="currentColor" d="M0 0h14v18l-7-5-7 5z" />
            </svg>
            {{ p.category }}
          </div>
          <h3>
            <a :href="pageLink(p.route)">{{ p.name }}</a>
          </h3>
          <p>{{ p.description }}</p>
        </div>

        <div v-if="p.open" class="stage" aria-hidden="true">
          <img :src="handoff" width="1486" height="590" alt="" decoding="async" loading="eager" />
        </div>
        <svg v-else-if="p.id === 'repo-behavior-map'" class="artwork map" aria-hidden="true" viewBox="0 0 150 155">
          <defs>
            <linearGradient id="map-paper" x1="0" x2="0.8" y1="0" y2="1">
              <stop stop-color="#edfffd" /><stop offset="1" stop-color="#80d8c6" />
            </linearGradient>
            <linearGradient id="map-side" x1="0" x2="1" y1=".1" y2=".6">
              <stop stop-color="#26b5ac" /><stop offset="1" stop-color="#11647a" />
            </linearGradient>
          </defs>
          <g stroke-linejoin="round" stroke-width="1.4">
            <g v-for="(y, i) in [38, 19, 0]" :key="y" :transform="'translate(0,' + y + ')'" :opacity="0.45 + i * 0.275">
              <path d="m8 56 66 37 68-38v7L74 101 8 63Z" fill="url(#map-side)" stroke="#138c89" />
              <path d="M8 56 75 17 142 55 74 94Z" fill="url(#map-paper)" stroke="#36ad9c" />
            </g>
          </g>
          <g fill="none" stroke="#146a72" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
            <path d="m43 54 31-18 32 18-32 18-31-18 15-9" />
            <path class="walk" d="m43 54 31-18 32 18" stroke="#007767" stroke-width="4" />
          </g>
          <g stroke="#fff" stroke-width="3">
            <circle cx="43" cy="54" r="8" fill="#196978" />
            <circle cx="74" cy="36" r="8" fill="#27aa99" />
            <circle cx="106" cy="54" r="8" fill="#ef8d46" />
            <circle cx="74" cy="72" r="7" fill="#5199a5" />
          </g>
        </svg>
        <svg v-else class="artwork orbit" aria-hidden="true" viewBox="0 0 150 155">
          <defs>
            <radialGradient id="orb" cx=".27" cy=".21" r=".83">
              <stop stop-color="#fffaf5" /><stop offset=".24" stop-color="#cec2ff" />
              <stop offset=".72" stop-color="#9077ec" /><stop offset=".9" stop-color="#634fb4" />
              <stop offset="1" stop-color="#aab6ff" />
            </radialGradient>
            <linearGradient id="ribbon" x1="0" x2=".67" y1="0" y2="1">
              <stop stop-color="#685cc4" /><stop offset=".42" stop-color="#9c85f0" />
              <stop offset=".74" stop-color="#c3b6ff" /><stop offset="1" stop-color="#806ad2" />
            </linearGradient>
          </defs>
          <g transform="translate(75 77) rotate(-32)" fill="none">
            <ellipse rx="72" ry="25" stroke="#715cb4" stroke-width="3" />
            <ellipse rx="71" ry="24" stroke="url(#ribbon)" stroke-width="4" transform="rotate(82)" />
            <circle r="40" fill="url(#orb)" />
            <path d="M-72 0a72 25 0 0 0 144 0" stroke="url(#ribbon)" stroke-width="6" />
            <path d="M-71 0a71 24 0 0 0 142 0" stroke="url(#ribbon)" stroke-width="5" transform="rotate(82)" />
            <circle cx="60" cy="13" r="9" fill="#f6ad62" stroke="#ffdfae" stroke-width="2" />
            <circle cx="-56" cy="-15" r="6" fill="url(#orb)" />
          </g>
        </svg>
        <div class="actions">
          <a class="story" :href="pageLink(p.route) + (p.id === 'repo-behavior-map' ? '#lab' : '')"
            :aria-label="p.name + ' · ' + p.label">
            {{ p.label }} <svg class="icon" aria-hidden="true"><use href="#sz-arrow" /></svg>
          </a>
          <a v-if="p.id === 'aether'" class="tour" :href="pageLink('/ai/aether-guide')">互动导览</a>
          <a class="source" :href="profile + '/' + p.id" target="_blank" rel="noopener noreferrer"
            :aria-label="p.name + (p.open ? ' · GitHub 源码' : ' · GitHub 仓库，需授权访问')">
            <svg v-if="!p.open" class="lock" viewBox="0 0 20 20" aria-hidden="true">
              <rect x="4" y="9" width="12" height="9" rx="2" /><path d="M6.5 9V6a3.5 3.5 0 0 1 7 0v3" />
            </svg>
            {{ p.open ? 'GitHub 源码' : 'GitHub 需授权' }}
            <svg v-if="p.open" class="icon" aria-hidden="true"><use href="#sz-up-right" /></svg>
          </a>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped lang="scss">
.projects {
  width: var(--column);
  margin: clamp(30px, 3.3vw, 52px) auto 0;
  scroll-margin-top: 88px;
  .listtop > a,
  .actions > a {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    font-size: 14px;
    line-height: 1.4;
    color: var(--blue);
    font-weight: 550;
    &:hover { text-decoration: underline; text-underline-offset: 4px; }
  }
  .listtop .icon, .actions .icon { width: 15px; height: 15px; }
}
.shelf {
  display: grid;
  gap: clamp(14px, 1.4vw, 22px);
  grid-template-columns: minmax(0, 1.23fr) minmax(0, 1fr);
}
.project {
  --pad: clamp(22px, 2.35vw, 34px);
  display: flex;
  flex-direction: column;
  isolation: isolate;
  position: relative;
  overflow: hidden;
  padding: var(--pad) var(--pad) calc(var(--pad) - 10px);
  border-radius: 22px;
  background: var(--shelf-bg);
  box-shadow: inset 0 0 0 1px var(--edge);
  h3 {
    font-size: clamp(21px, 2.05vw, 32px);
    letter-spacing: -0.055em;
    line-height: 1.24;
    text-wrap: balance;
    margin-block: 9px;
    overflow-wrap: anywhere;
    a::after { position: absolute; inset: 0; content: ''; }
    a:focus-visible::after { outline: 3px solid var(--blue); outline-offset: -5px; border-radius: 22px; }
  }
  p {
    margin: 0;
    line-height: 1.65;
    font-size: clamp(14px, 1.12vw, 17px);
    color: var(--dim);
    text-wrap: pretty;
  }
  .kind {
    display: flex;
    align-items: center;
    gap: 10px;
    color: var(--hue);
    font-size: 13px;
    font-weight: 600;
    letter-spacing: .02em;
  }
  .actions {
    position: relative;
    display: flex;
    gap: 4px clamp(13px, 1.4vw, 24px);
    align-items: center;
    flex-wrap: wrap;
    margin-top: auto;
    padding-top: 10px;
    width: fit-content;
    .source { font-weight: 450; color: var(--dim); }
  }
  .copy { width: 70%; }
  .artwork {
    z-index: -1;
    position: absolute;
    width: 27%;
    right: 4%;
    top: 48%;
    transform: translateY(-50%);
    filter: drop-shadow(0 11px 9px var(--shade));
    overflow: visible;
  }
  .lock {
    width: 15px; height: 15px;
    stroke: currentColor; stroke-width: 1.5; fill: none;
  }
}
.repo-behavior-map {
  --hue: light-dark(#006e67, #67ddcb);
  --shade: #155f6136;
  --shelf-bg: radial-gradient(circle at 89% 50%, light-dark(#c9f2eb, #12524e), transparent 48%),
    light-dark(#eaf8f5, #112c30);
}
.aether {
  --hue: light-dark(#6044ac, #c1afff);
  --shade: #4f31992e;
  --shelf-bg: radial-gradient(circle at 88% 50%, light-dark(#e4dcff, #433474), transparent 51%),
    light-dark(#f4f0ff, #201e3b);
}
.project.android-dev-lessons {
  grid-row: 1 / 3;
  justify-content: space-between;
  color-scheme: dark;
  color: #ffffff;
  --blue: #b4d8ff;
  --dim: #c8d9f4;
  --hue: #ffc379;
  --shelf-bg: radial-gradient(ellipse at 50% 58%, #244878, transparent 74%), #10223f;
  .copy { width: 100%; }
  h3 { font-size: clamp(28px, 2.7vw, 42px); margin-block: 12px; }
  .stage {
    z-index: -1;
    display: grid;
    place-items: center;
    flex: 1;
    margin-block: 5px;
    background: radial-gradient(#b4e2ff29 0.75px, transparent 1px) 0 0 / 17px 17px;
    mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent);
    img { width: 90%; height: auto; }
  }
  .actions {
    margin-top: 0;
    gap: 6px 22px;
    .story {
      color: #142748;
      background: #f1f6ff;
      padding: 10px 16px;
      border-radius: 13px;
      &:hover { text-decoration: none; background: #d6e8ff; }
    }
  }
}
@media (prefers-reduced-motion: no-preference) {
  .project {
    transition: box-shadow .28s ease;
    .artwork { transition: transform .5s var(--spring); }
    .stage img { transition: transform .5s var(--spring); }
    &:hover, &:focus-within {
      box-shadow: inset 0 0 0 1px var(--edge), 0 14px 32px var(--shadow);
      .map { transform: translateY(-55%) rotate(-5deg); }
      .orbit { transform: translateY(-50%) rotate(15deg); }
      .stage img { transform: translateY(-4px) scale(1.04); }
    }
  }
}
@media (max-width: 1020px) {
  .shelf { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .project { --pad: 21px; }
  .project .actions > a { font-size: 13px; }
  .project .copy { width: 72%; }
  .project .artwork { top: 41%; width: 24%; }
  .aether .story .icon { display: none; }
  .project.android-dev-lessons .stage img { width: 100%; }
}
@media (max-width: 790px) {
  .shelf { grid-template-columns: minmax(0,1fr); gap: 14px; }
  .project {
    --pad: clamp(18px, 4.2vw, 26px);
    border-radius: 18px;
    .artwork { max-width: 145px; width: 26%; }
    h3 { font-size: clamp(19px, 4.7vw, 26px); }
  }
  .project.android-dev-lessons {
    grid-row: auto;
    padding-bottom: var(--pad);
    h3 { font-size: clamp(24px, 6.6vw, 32px); }
    .stage { margin: 9px 0 0; }
    .stage img { max-width: 480px; }
  }
}
@media (max-width: 460px) {
  .project .copy { width: 100%; }
  .project .copy p { width: 71%; }
  .project .artwork { width: 23%; top: 47%; }
  .project .actions { gap: 0 12px; padding-top: 6px; }
  .project.android-dev-lessons .copy p { width: 100%; }
}
@media (max-width: 370px) {
  .project { --pad: 16px; }
  .project .kind { font-size: 12px; }
  .project .actions > a { font-size: 12px; }
  .project .actions { gap: 0 9px; }
  .project.android-dev-lessons .actions { gap: 0 14px; }
  .project .artwork { top: 49%; }
  .aether .artwork { top: 43%; }
}
</style>
