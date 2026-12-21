const http = require('node:http');
const https = require('node:https');
const { 记录静默异常 } = require('./静默异常.cjs');

const 代理参数 = Object.freeze({ keepAlive: true, keepAliveMsecs: 15000, maxSockets: 8, maxFreeSockets: 8, scheduling: 'lifo' });
const 预热路径 = '/api/settings';
const 重试错误 = new Set(['ECONNRESET', 'EPIPE', 'ETIMEDOUT', 'ECONNABORTED']);

function 建代理表() {
  return { http: new http.Agent(代理参数), https: new https.Agent(代理参数), 会话: new Map() };
}

function 取代理(表, 协议) {
  return 协议 === 'http:' ? 表.http : 表.https;
}

function 记会话(表, 主机, 套接字) {
  if (!表 || !套接字 || typeof 套接字.getSession !== 'function') return;
  try {
    const 会话 = 套接字.getSession();
    if (会话 && 会话.length > 0) 表.会话.set(主机, 会话);
  } catch (错误) { 记录静默异常('上游连接', '会话记录失败', 错误, { 频控: 20 }); }
}

function 取会话(表, 主机) {
  return (表 && 表.会话.get(主机)) || null;
}

function 可重试(方法, 错误) {
  return (方法 === 'GET' || 方法 === 'HEAD') && Boolean(错误) && 重试错误.has(错误.code);
}

function 预热(表, 源地址) {
  return new Promise((结束) => {
    let 目标;
    try {
      目标 = new URL(预热路径, 源地址);
    } catch {
      结束(false);
      return;
    }
    let 已结束 = false;
    const 收摊 = (值) => {
      if (已结束) return;
      已结束 = true;
      结束(值);
    };
    let 请求;
    try {
      请求 = (目标.protocol === 'http:' ? http : https).request(目标, { method: 'GET', agent: 取代理(表, 目标.protocol), headers: { host: 目标.host } }, (响应) => {
        记会话(表, 目标.host, 响应.socket);
        响应.resume();
        响应.on('end', () => 收摊(true));
        响应.on('error', () => 收摊(false));
      });
    } catch {
      收摊(false);
      return;
    }
    请求.setTimeout(8000, () => {
      请求.destroy();
      收摊(false);
    });
    请求.on('error', () => 收摊(false));
    请求.end();
  });
}

module.exports = { 代理参数, 预热路径, 建代理表, 取代理, 记会话, 取会话, 预热, 可重试 };
