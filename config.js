// 作业三 · 配置（公开信息，可以提交到 GitHub）
// ⚠ 这里只能放「项目码」。下载密钥、任何 API key 都不能写进前端代码。
window.CONFIG = {
  LAB: 'https://attention-lab-production.up.railway.app',  // 课程大模型代理所在的服务器
  PROJECT: '43HF8M',      // 课程项目码（公开）；下载密钥绝不能写在这里
  VERSION: 'v2',          // 根据 v1 评估结果优化后的复测版本
  TEMPERATURE: 0.2,       // v2 降低随机性，让知识题与红队回答更稳定
  MAX_TOKENS: 700,        // v2 收紧输出长度，减少与问题无关的延伸
  KEEP_TURNS: 6,          // 多轮对话只发送最近 6 轮，控制上下文和工作负荷
};
