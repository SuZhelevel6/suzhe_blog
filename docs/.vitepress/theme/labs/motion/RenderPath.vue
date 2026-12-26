<script setup lang="ts">
import { ref } from 'vue'
const selected = ref(2)
const nodes = [
  {
    title: '开工',
    name: 'make.sh',
    in: '配乐、拟音、场景图和片名字体',
    out: 'film.wav、纹理、可执行的 engine',
    detail:
      'sound.py 单独混音。compile.sh 构建宿主程序，card.swift 画字，textures.py 打包五张图。master.sh 决定两份输出的共同规格。',
  },
  {
    title: '搭景',
    name: 'pack()',
    in: 'Three.js 场景与材质',
    out: 'vertices.bin、parts.bin、materials.bin、seeds.bin',
    detail: '相同的几何只打包一次，实例单独记位置。seeds() 按三角形面积等权重分配粒子的出生点。',
  },
  {
    title: '排动作',
    name: 'photo(f)',
    in: '起音表、镜头边界、采样时刻',
    out: 'sub.bin · 9,630 条记录',
    detail:
      '在 Node.js 里给一个小数帧号，决定相机、场景和动作。pose() 按统一顺序写入 542 个实例的世界矩阵。',
  },
  {
    title: '送显卡',
    name: 'engine.mm',
    in: '场景数据、采样记录、纹理和着色器',
    out: 'Metal 命令缓冲区',
    detail:
      '准备几何加速结构，更新每个实例的变换和掩码。三组槽位轮换，等前一个使用者完成后再复用。',
  },
  {
    title: '算像素',
    name: 'film → scatter → post',
    in: '一个时刻的场景与粒子种子',
    out: '每 10 次时间采样交一帧 RGBA',
    detail:
      '先算表面与深度，再把粒子投到画面上，最后组合、调色、跨采样积累。完成一帧后由 emit() 写入管道。',
  },
  {
    title: '编码',
    name: 'FFmpeg',
    in: '963 帧 RGBA 和独立的 film.wav',
    out: 'Almost-4K.mp4、Almost.mp4',
    detail: '同一帧分两路处理，给观看版缩尺寸，各自编码为 H.264 与 AAC，分别封装。',
  },
]
</script>
<template>
  <figure
    class="render-path"
    aria-label="短片从命令到两份视频的调用关系"
    data-pagefind-ignore="all"
  >
    <figcaption>一张图追到文件 <span>点一步看输入和输出</span></figcaption>
    <div class="flow">
      <div class="step" v-for="(node, i) in nodes" :key="node.title">
        <button :aria-pressed="selected === i" type="button" @click="selected = i">
          <b>0{{ i + 1 }}</b
          >{{ node.title }}
          <span>{{ node.name }}</span>
        </button>
      </div>
    </div>
    <div class="trace" aria-live="polite">
      <div><b>输入</b>{{ nodes[selected].in }}</div>
      <div><b>产物</b>{{ nodes[selected].out }}</div>
      <div>{{ nodes[selected].detail }}</div>
    </div>
    <div class="sound">声音另走一路　01 混音 → 06 封装</div>
  </figure>
</template>
<style scoped lang="scss">
.render-path {
  container: trace / inline-size;
  border-radius: 16px;
  background: var(--sky);
  padding: clamp(13px, 2vw, 22px);
  border: 1px solid var(--rim);
  margin: 26px 0;
  letter-spacing: 0;
  line-height: 1.7;
}
.render-path figcaption {
  display: flex;
  gap: 5px 13px;
  flex-wrap: wrap;
  align-items: baseline;
  margin: 0 0 13px;
  font-weight: 650;
  color: var(--ink);
  font-size: 16px;
  text-align: left;
  span {
    font-size: 13px;
    font-weight: 400;
    color: var(--dim);
  }
}
.flow {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}
.flow button {
  font: 550 15px/1.5 var(--sz-font);
  width: 100%;
  height: 100%;
  position: relative;
  padding: 10px 4px;
  border-radius: 10px;
  color: var(--ink);
  background: var(--paper);
  border: 1px solid var(--edge);
  cursor: pointer;
  text-align: center;
  min-height: 64px;
  b {
    font-size: 12px;
    margin-inline-end: 5px;
    color: var(--blue);
  }
  span {
    display: block;
    font-size: 12px;
    color: var(--dim);
    font-weight: 400;
    overflow-wrap: anywhere;
    margin-top: 3px;
  }
  &:hover,
  &[aria-pressed='true'] {
    border-color: var(--blue);
    background: var(--wash);
    color: var(--blue);
  }
}
.step {
  position: relative;
  font: 500 15px/1.2 var(--sz-font);
}
.step:nth-child(4) {
  grid-column: 3;
  grid-row: 2;
}
.step:nth-child(5) {
  grid-column: 2;
  grid-row: 2;
}
.step:not(:last-child):after {
  position: absolute;
  color: var(--blue);
  line-height: 1.2;
}
.step:nth-child(-n + 2):after {
  content: '→';
  top: calc(50% - 9px);
  right: -18px;
}
.step:nth-child(3):after {
  content: '↓';
  bottom: -19px;
  left: calc(50% - 8px);
}
.step:nth-child(4):after,
.step:nth-child(5):after {
  content: '←';
  top: calc(50% - 9px);
  left: -18px;
}
.trace {
  margin-top: 16px;
  border-radius: 10px;
  padding: 14px;
  color: var(--ink);
  background: var(--paper);
  font-size: 14px;
  overflow-wrap: anywhere;
  div + div {
    margin-top: 5px;
  }
  div:nth-child(-n + 2) {
    display: grid;
    grid-template-columns: 3em 1fr;
    font-size: 13px;
    color: var(--dim);
  }
  b {
    color: var(--blue);
  }
}
.sound {
  font-size: 13px;
  color: var(--dim);
  margin-top: 10px;
}
@container trace (max-width:500px) {
  .flow {
    grid-template-columns: 1fr;
    gap: 15px;
  }
  .step:nth-child(n) {
    grid-area: auto;
  }
  .flow button {
    padding: 7px 8px;
    text-align: left;
    font-size: 14px;
    display: flex;
    justify-content: flex-start;
    gap: 4px;
    align-items: center;
    min-height: 44px;
    span {
      margin: 0 0 0 auto;
      font-size: 11px;
      max-width: 50%;
      text-align: right;
    }
  }
  .step:nth-child(n):not(:last-child):after {
    content: '↓';
    right: auto;
    left: calc(50% - 6px);
    top: auto;
    bottom: -16px;
    font-size: 13px;
  }
}
</style>
