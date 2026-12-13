// 作业三 · 配置（公开信息，可以提交到 GitHub）
// ⚠ 这里只能放「项目码」。下载密钥、任何 API key 都不能写进前端代码。
window.CONFIG = {
  LAB: 'https://attention-lab-production.up.railway.app',  // 课程大模型代理所在的服务器
  PROJECT: '43HF8M',      // 课程项目码（公开）；下载密钥绝不能写在这里
  VERSION: 'v1',          // 正式首次测试版本；完成一轮评估与修改后再升级为 v2
  TEMPERATURE: 0.3,       // 0–1.5：越低越稳定，答知识题建议 0.2–0.5
  MAX_TOKENS: 1200,       // 单次回答上限（≤ 2000）
  KEEP_TURNS: 6,          // 多轮对话只发送最近 6 轮，控制上下文和工作负荷
};
