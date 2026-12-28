<script setup lang="ts">
import { computed } from 'vue'
import { withBase } from 'vitepress'
import { isArticle, pageLink, type BlogEntry } from './articles'
import { picks } from './picks'

const props = defineProps<{ pages: BlogEntry[] }>()
const recent = computed(() =>
  props.pages
    .filter(
      (p) =>
        isArticle(p) && ![picks.boot.route, picks.anr.route, picks.flow.route, picks.aether.route].includes(p.route),
    )
    .sort((a, b) => b.meta.date.localeCompare(a.meta.date))
    .slice(0, 3),
)
</script>
<template>
  <section id="recent" aria-labelledby="recent-title" v-if="recent.length">
    <div class="listtop">
      <h2 id="recent-title">最近更新</h2>
      <a class="vp-raw" :href="withBase('/feed.xml')">
        <svg viewBox="0 0 20 20" class="icon" aria-hidden="true">
          <circle cx="4" cy="16" r="1.3" fill="currentColor" />
          <path d="M3 9a8 8 0 0 1 8 8M3 3a14 14 0 0 1 14 14" />
        </svg>
        RSS 订阅
      </a>
    </div>
    <div class="latest">
      <a v-for="{ route, meta } of recent" :key="route" :href="pageLink(route)">
        <time :datetime="meta.date.slice(0, 10).replaceAll('/', '-')">{{
          meta.date.slice(0, 10)
        }}</time>
        <svg class="icon" aria-hidden="true"><use href="#sz-up-right" /></svg>
        <h3>{{ meta.title }}</h3>
        <p>{{ meta.description }}</p>
      </a>
    </div>
  </section>
</template>

<style lang="scss">
.suzhe-home #recent {
  width: var(--column);
  margin: clamp(44px, 5.3vw, 80px) auto 0;
  .listtop a {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    color: var(--blue);
    font-size: 14px;
  }
  .icon {
    width: 17px;
    height: 17px;
  }
  .latest {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: clamp(22px, 3.8vw, 66px);
    a {
      border-top: 1px solid var(--rule);
      display: grid;
      grid-template-columns: 1fr auto;
      align-content: start;
      gap: 12px;
      padding-top: 22px;
      transition: border-color 0.22s;
      &:hover {
        border-color: var(--blue);
        color: var(--blue);
        .icon {
          transform: translate(2px, -2px);
        }
      }
    }
    time {
      font-size: 13px;
      color: var(--dim);
    }
    .icon {
      transition: transform 0.3s var(--spring);
    }
    h3,
    p {
      grid-column: 1/-1;
    }
    h3 {
      font-size: clamp(17px, 1.5vw, 22px);
      font-weight: 620;
      line-height: 1.52;
      text-wrap: pretty;
      letter-spacing: -0.02em;
    }
    p {
      font-family: var(--body-font);
      margin: 0;
      font-size: 15px;
      color: var(--dim);
      line-height: 1.78;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    @media (max-width: 760px) {
      grid-template-columns: minmax(0, 1fr);
      gap: 18px;
      a {
        gap: 7px;
        padding-top: 16px;
      }
      p {
        font-size: 14px;
        -webkit-line-clamp: 2;
      }
      time {
        font-size: 12px;
      }
    }
  }
}
.suzhe-home .categories .labs-link .flask {
  color: var(--blue);
  margin: 0;
  width: 23px;
  height: 23px;
}
</style>
