import { readFileSync } from 'node:fs'
import type { Bench } from './quality'

// 浏览器和可下载的 Python 实验共用公开的教学数据。构建时加载，不额外发请求。
export default {
  watch: '../../../../public/ai-native/bench.json',
  load(files: string[]): Bench {
    if (files.length !== 1) throw new Error('找不到教材实验数据 bench.json')
    return JSON.parse(readFileSync(files[0], 'utf8'))
  },
}
export declare const data: Bench
