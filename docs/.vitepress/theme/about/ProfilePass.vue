<script setup lang="ts">
import { ref } from 'vue'
import { withBase } from 'vitepress'
import { signaturePath } from '../home/scene/signature.js'

const turned = ref(false)
const signature = signaturePath()

// Keep the outer hit area stationary while the glass tips under the pointer.
function tilt(e: PointerEvent) {
  if (e.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const button = e.currentTarget as HTMLElement
  const box = button.getBoundingClientRect()
  const x = (e.clientX - box.left) / box.width - 0.5
  const y = (e.clientY - box.top) / box.height - 0.5
  button.style.setProperty('--pitch', -10 * y + 'deg')
  button.style.setProperty('--yaw', 14 * x + 'deg')
  button.style.setProperty('--shine', (x + 0.5) * 100 + '%')
}

function rest(e: PointerEvent) {
  const button = e.currentTarget as HTMLElement
  for (const key of ['--pitch', '--yaw', '--shine']) button.style.removeProperty(key)
}
</script>

<template>
  <div class="pass-space">
    <div class="pass-rig">
      <svg aria-hidden="true" viewBox="0 0 400 380" class="ribbon" fill="none">
        <defs>
          <path id="ribbon-path" d="M-95 -10C-48 183 299 132 300 310" />
          <linearGradient id="thread" x1="32" y1="80" x2="275" y2="297" gradientUnits="userSpaceOnUse">
            <stop stop-color="#204999" />
            <stop offset=".26" stop-color="#4d86ee" />
            <stop offset=".53" stop-color="#1a4baf" />
            <stop offset=".72" stop-color="#3765c7" />
            <stop offset=".91" stop-color="#24499e" />
            <stop offset="1" stop-color="#13285c" />
          </linearGradient>
          <linearGradient id="titanium">
            <stop stop-color="#5d6d84" />
            <stop offset=".08" stop-color="#eaf1ff" />
            <stop offset=".19" stop-color="#93a6c7" />
            <stop offset=".35" stop-color="#ffffff" />
            <stop offset=".65" stop-color="#c2cddd" />
            <stop offset=".85" stop-color="#8c98a8" />
            <stop offset=".96" stop-color="#f5f9ff" />
            <stop offset="1" stop-color="#778395" />
          </linearGradient>
          <pattern id="weave" width="3.6" height="3.6" patternUnits="userSpaceOnUse">
            <path d="M0 0h3.6M0 1.8h3.6" stroke="#d8ebff" stroke-opacity=".23" stroke-width=".65" />
            <path d="M0 0v3.6M1.8 0v3.6" stroke="#021a49" stroke-opacity=".22" stroke-width=".8" />
          </pattern>
        </defs>
        <use href="#ribbon-path" stroke="#143482" stroke-width="45" />
        <use href="#ribbon-path" stroke="url(#thread)" stroke-width="42" />
        <use
          href="#ribbon-path"
          stroke="#d6ebff"
          stroke-width="37"
          stroke-dasharray="2 3"
          opacity=".45"
        />
        <use href="#ribbon-path" stroke="url(#thread)" stroke-width="34" />
        <use href="#ribbon-path" stroke="url(#weave)" stroke-width="42" />
        <text fill="#e6f1ff" font-size="13" font-weight="650" letter-spacing="2" opacity=".96">
          <textPath href="#ribbon-path" startOffset="43%" dy="4">SUZHE　 /　 SUZHE</textPath>
        </text>
        <rect
          x="291"
          y="311"
          width="18"
          height="35"
          rx="7"
          fill="url(#titanium)"
          stroke="#506987"
          stroke-width="1.4"
        />
        <rect x="279" y="320" width="42" height="42" rx="12" stroke="#495778" stroke-width="9" />
        <rect x="279" y="320" width="42" height="42" rx="12" stroke="url(#titanium)" stroke-width="7" />
        <g transform="rotate(-8 300 300)">
          <rect x="275" y="286" width="50" height="34" rx="6" fill="url(#titanium)" stroke="#687186" />
          <path d="M279 291h42m-42 24h42" stroke="#fff" opacity=".7" />
          <circle cx="300" cy="303" r="6" fill="url(#titanium)" stroke="#8297b1" />
        </g>
      </svg>
      <button
        class="pass-hit"
        type="button"
        :aria-pressed="turned"
        :aria-label="turned ? '翻回苏柘的名片' : '翻转名片，查看寄语'"
        @pointermove="tilt"
        @pointerleave="rest"
        @click="turned = !turned"
      >
        <span class="pass-tilt">
          <span class="turn" :class="{ reversed: turned }">
            <span class="pass-face front" :aria-hidden="turned">
              <span class="hole"></span>
              <span class="portrait"
                ><img :src="withBase('/touxiang.jpg')" width="156" height="156" alt="苏柘的头像"
              /></span>
              <svg class="autograph" viewBox="0 0 1330 456" aria-label="SuZhe">
                <path
                  :d="signature"
                  fill="none"
                  stroke="currentColor"
                  stroke-linecap="round"
                  stroke-width="61"
                />
              </svg>
              <span class="role">Android Developer</span>
              <span class="pass-bottom"
                ><img :src="withBase('/logo.svg')" alt="" width="22" height="22" /><span
                  >翻面
                  <svg class="icon" viewBox="0 0 24 24">
                    <path d="M5 6h12a5 5 0 0 1 0 10h-2M8 11l-5 5 5 5M3 16h13" /></svg></span
              ></span>
            </span>
            <span class="pass-face back" :aria-hidden="!turned">
              <span class="hole"></span>
              <span class="quote"
                >当 AI 浪潮奔涌而来，唯有拥抱变革者，方能驾驭时代的风帆，驶向星辰大海。</span
              >
              <span class="pass-bottom"
                >苏柘
                <span
                  >翻回
                  <svg class="icon" viewBox="0 0 24 24">
                    <path d="M5 6h12a5 5 0 0 1 0 10h-2M8 11l-5 5 5 5M3 16h13" /></svg></span
              ></span>
            </span>
          </span>
        </span>
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.pass-space {
  grid-area: badge;
  display: grid;
  align-items: center;
  justify-items: center;
  position: relative;
}
.pass-rig {
  width: clamp(230px, 22.4vw, 322px);
  aspect-ratio: 0.74;
  position: relative;
  translate: 5% 0;
  container-type: inline-size;
}
.ribbon {
  overflow: visible;
  width: 142%;
  max-width: none;
  height: auto;
  position: absolute;
  left: -56.5%;
  bottom: 89%;
  pointer-events: none;
  z-index: 2;
  filter: drop-shadow(4px 9px 6px #1129561c);
}
.pass-hit {
  width: 100%;
  height: 100%;
  display: block;
  perspective: 1050px;
  border-radius: 10cqw;
}
.pass-tilt,
.turn,
.pass-face {
  position: absolute;
  inset: 0;
  display: block;
  border-radius: 10cqw;
}
.pass-tilt,
.turn {
  transform-style: preserve-3d;
}
.pass-tilt {
  transform-origin: 50% 5%;
  transform: rotate(8deg) rotateX(var(--pitch, 0deg)) rotateY(var(--yaw, 0deg));
  transition: transform 0.72s cubic-bezier(0.17, 1.32, 0.42, 1);
}
.pass-hit:hover .pass-tilt {
  transition-duration: 0.27s;
}
.pass-hit:active .pass-tilt {
  scale: 0.987;
}
.turn {
  transition: transform 0.86s cubic-bezier(0.21, 0.76, 0.19, 1.07);
}
.turn.reversed {
  transform: rotateY(180deg);
}
.pass-face {
  backface-visibility: hidden;
  overflow: hidden;
  background: linear-gradient(145deg, #ffffffab, #fffc 47%, #c9dfff94 88%, #eafaffae);
  border: 1px solid #ffffffc0;
  box-shadow:
    0 1px 2px #fff9 inset,
    0 -2px 2px #fdfdff inset,
    0 0 0 3px #ffffff5c inset,
    0 -3px 0 #8fb6f487,
    0 2px 3px #3471b036,
    0 2.5cqw 4.5cqw -1cqw #18408328,
    1cqw 10cqw 15cqw -4cqw #264f9930;
}
.pass-face:before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(113deg, transparent 27%, #fff8 45%, transparent 57%) var(--shine, 74%)
    center / 246% 100%;
  opacity: 0.7;
  transition: background-position 0.34s ease-out;
}
.pass-face:after {
  content: '';
  position: absolute;
  inset: 1.5cqw;
  border-radius: 8.5cqw;
  pointer-events: none;
  border: 1px solid #92abc53d;
}
.hole {
  position: absolute;
  left: 38%;
  top: 5.1%;
  width: 24%;
  height: 3.7%;
  border-radius: 12cqw;
  background: #c0d6ef;
  box-shadow:
    0 1px 2px #2347798f inset,
    0 1px 2px #fff;
}
.portrait {
  position: absolute;
  width: 49%;
  aspect-ratio: 1;
  left: 25.5%;
  top: 17.2%;
  padding: 1.55cqw;
  border-radius: 50%;
  background: linear-gradient(135deg, #85b5ff, #fff 40%, #7bb5ff);
  box-shadow:
    0 5px 24px #458bdb2c,
    0 0 0 1px #fff;
}
.portrait img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: inherit;
}
.autograph {
  position: absolute;
  top: 54%;
  left: 24%;
  width: 52%;
  color: #164b9b;
}
.role {
  position: absolute;
  top: 70%;
  left: 0;
  width: 100%;
  font: 500 4.45cqw/1.2 var(--vp-font-family-mono);
  letter-spacing: 0.015em;
}
.pass-bottom {
  position: absolute;
  bottom: 5.5%;
  left: 9%;
  width: 82%;
  padding: 4.5cqw 0 0;
  border-top: 1px solid var(--edge);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 4.1cqw;
  font-weight: 550;
}
.pass-bottom img {
  width: 7.8cqw;
  height: auto;
}
.pass-bottom > span {
  display: flex;
  align-items: center;
  gap: 1.8cqw;
}
.pass-bottom .icon {
  width: 5.7cqw;
  height: 5.7cqw;
}
.back {
  transform: rotateY(180deg);
}
.quote {
  position: absolute;
  top: 20%;
  left: 11%;
  width: 78%;
  text-align: left;
  text-wrap: balance;
  font-size: 6.55cqw;
  font-weight: 540;
  line-height: 1.77;
}
.quote::before {
  content: '“';
  display: block;
  font:
    600 18cqw/0.6 Georgia,
    serif;
  color: var(--blue);
}
html.dark .pass-face {
  background: linear-gradient(145deg, #253757f0, #121d35f2 45%, #18325dd9 88%, #3467a67a);
  border-color: #c5e1ff77;
  box-shadow:
    0 1px 2px #effbffad inset,
    0 -2px 2px #a0d8ffba inset,
    0 0 0 3px #c9e3ff18 inset,
    0 2px 3px #3872a65e,
    0 13px 24px #02071177,
    0 26px 70px #04091e99;
}
html.dark .pass-face:before {
  opacity: 0.15;
}
html.dark .pass-face:after {
  border-color: #c5dcff24;
}
html.dark .autograph {
  color: #b3d9ff;
}
html.dark .hole {
  background: #0f1c34;
  box-shadow:
    0 2px 4px #020a1d inset,
    0 1px 2px #91afdb;
}
html.dark .pass-bottom img {
  filter: brightness(2.1);
}
@media (max-width: 740px) {
  .pass-rig {
    width: clamp(129px, 35vw, 205px);
    translate: 0 0;
  }
  .pass-tilt {
    transform: rotate(5deg);
  }
  .role {
    font-size: max(8px, 4.4cqw);
  }
  .pass-bottom {
    font-size: max(10px, 4.5cqw);
  }
  .pass-bottom .icon {
    width: 7cqw;
    height: 7cqw;
  }
  .quote {
    font-size: max(10px, 6.6cqw);
    line-height: 1.55;
    top: 17%;
  }
}
@media (prefers-reduced-motion: reduce) {
  .turn,
  .pass-tilt,
  .pass-face:before {
    transition: none;
  }
}
</style>
