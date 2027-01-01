export const labWorks = [
  {
    id: 'light',
    kind: 'light',
    title: '寻光',
    word: 'RADIANCE',
    hint: '左右拖动',
    keywords: '光影 波形 全息 曲面 星云 WebGL',
    alt: '近处的发光曲线层叠成曲面，远处隐约浮现几何轮廓',
    gesture: '慢慢横拖，试着在曲面与星云重叠的一瞬停下来。轻点换幕，快划则沿手势方向抵达一端。',
    story: '曲面由一排排明暗相间的曲线叠成。拖动时，近处的线条先弯折、淡出，远处的几何轮廓才浮现。'
  },
  {
    id: 'M4',
    kind: 'instruments',
    title: '失焦',
    word: 'FOCUS',
    hint: '拖动对焦',
    keywords: '镜头 对焦 光圈 镜片 合焦',
    alt: '光线穿过一组镜片，在光轴右端形成两个光点',
    gesture: '慢慢拉开镜片，看最右侧的两个光点在哪里重合。再往前一点，它们又会分开。',
    story: '每组镜片沿光轴移动的距离都不同。九片叶片绕光圈中心转动，穿过镜组的光线随之收拢或散开。'
  },
  {
    id: 'S3',
    kind: 'instruments',
    title: '夜班',
    word: 'SIGNAL',
    hint: '滑动调谐',
    keywords: '终端 电脑 调频 调谐 扫描线 锁定',
    alt: '一张脸隐没在老式显示器的横带和雪花中',
    gesture: '从左往右调，找到藏在雪花里的那张脸。调过头了，信号又会散掉。',
    story: '屏幕里的影像被切成一条条横带。越靠近清晰的频点，横带间的错位越小，杂讯越少。玻璃外的机壳和电缆始终留在原处。'
  },
  {
    id: 'S4',
    kind: 'instruments',
    title: '回车',
    word: 'RETURN',
    hint: '点按键帽',
    keywords: '键盘 输入 纸带 打字 键帽',
    alt: '一条打孔纸带从倾斜的机械键盘背后伸出',
    gesture: '连敲同一枚键，看看背后的纸带。也可以在键盘上横扫，一路敲过去。',
    story: '先把落点还原到平放的键盘上，再按每一行的键宽找到最近的键帽。键帽按下又弹起，纸带上的孔位每次都向前走一步。'
  },
  {
    id: 'X1',
    kind: 'instruments',
    title: '读盘',
    word: 'ORBIT',
    hint: '拨动唱臂',
    keywords: '唱片 唱针 轨道 唱臂 旋转',
    alt: '唱臂斜伸向唱片，针尖下的一圈唱纹发亮',
    gesture: '向右拖，让唱针从外圈滑向内圈。试试在两圈之间停下，看亮线怎样接住针尖。',
    story: '盘面上的圆从侧面看成了椭圆。把针尖的位置投回正面，就能找到它落在哪道唱纹上。再用同样的倾角把这道唱纹画亮。'
  }
] as const

export type LabWork = typeof labWorks[number]
