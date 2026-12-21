const 默认端口 = 47816;
const 端口候选数 = 10;
const 端口下限 = 1024;
const 端口上限 = 65535;

function 合法端口(值) {
  const 端口 = Number(值);
  return Number.isInteger(端口) && 端口 >= 端口下限 && 端口 <= 端口上限 ? 端口 : 0;
}

function 候选端口序列({ 持久化, 环境覆盖, 默认 = 默认端口, 候选数 = 端口候选数 } = {}) {
  const 头部 = [合法端口(持久化), 合法端口(环境覆盖), 合法端口(默认)];
  const 基准 = 头部[2] || 默认端口;
  const 序列 = [...头部];
  for (let 步 = 0; 步 <= Math.max(0, Math.floor(Number(候选数) || 0)); 步 += 1) 序列.push(基准 + 步);
  const 候选 = [...new Set(序列.filter(端口 => 端口 >= 端口下限 && 端口 <= 端口上限))];
  候选.push(0);
  return 候选;
}

async function 选可用端口(候选, 探测) {
  const 名单 = Array.isArray(候选) ? 候选 : [];
  const 失败表 = [];
  for (const 端口 of 名单) {
    try {
      const 实得 = 合法端口(await 探测(端口));
      if (!实得) throw new Error('探测返回端口非法');
      return { 端口: 实得, 失败表 };
    } catch (错误) {
      失败表.push({ 端口, 码: String((错误 && (错误.code ?? 错误.message)) ?? 错误) });
    }
  }
  const 明细 = 失败表.map(项 => `${项.端口}(${项.码})`).join(', ');
  const 错误 = new Error(`GTA6_DESKTOP_PORT_UNAVAILABLE：候选端口全部绑定失败 [${明细}]`);
  错误.失败表 = 失败表;
  throw 错误;
}

module.exports = { 默认端口, 端口候选数, 端口下限, 端口上限, 合法端口, 候选端口序列, 选可用端口 };
