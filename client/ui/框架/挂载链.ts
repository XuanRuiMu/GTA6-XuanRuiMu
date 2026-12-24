export type 画面启动依赖 = {
  确保框架: () => Promise<void>;
  确保游戏界面: () => Promise<void>;
  启动世界: () => Promise<void>;
  记录错误: (标签: string, 错误: unknown) => void;
};

export function 编排画面启动(依赖: 画面启动依赖): () => Promise<void> {
  return () => 依赖.确保框架()
    .catch((错误) => { 依赖.记录错误('GAME_UI_FRAME_LOAD_FAILED', 错误); })
    .then(() => { void 依赖.确保游戏界面(); return 依赖.启动世界(); });
}
