export const 状态列表 = Object.freeze(['通过', '失败', '环境缺失', '跳过']);

export function 判定状态(输入) {
  const 跳过 = 输入?.跳过 === true;
  if (跳过) return '跳过';
  const 环境缺失 = 输入?.环境缺失 === true;
  if (环境缺失) return '环境缺失';
  const 退出码 = Number(输入?.退出码);
  return 退出码 === 0 ? '通过' : '失败';
}

export function 解析指标(编号, 输出) {
  const 文本 = String(输出 ?? '');
  if (编号 === 2) {
    const 通过 = /ℹ pass (\d+)/.exec(文本);
    const 失败 = /ℹ fail (\d+)/.exec(文本);
    if (通过) return { 测试条数: Number(通过[1]), 失败条数: 失败 ? Number(失败[1]) : 0 };
  }
  if (编号 === 7) {
    const 块们 = [...文本.matchAll(/([\w./-]+\.js)\s+([\d,.]+)\s*(kB|MB)/g)].map(匹配 => ({
      文件: 匹配[1],
      数值: Number(匹配[2].replace(/,/g, '')),
      单位: 匹配[3]
    }));
    if (!块们.length) return {};
    const 主块 = 块们.find(块 => /(^|\/)index-[^/]+\.js$/.test(块.文件)) ?? 块们.reduce((大, 块) => (块.单位 === 'MB' || 块.数值 > 大.数值 ? 块 : 大));
    return { 构建体积: `${主块.数值} ${主块.单位}` };
  }
  return {};
}

export function 汇总(结果列表) {
  const 计 = { 通过: 0, 失败: 0, 环境缺失: 0, 跳过: 0 };
  for (const 项 of 结果列表) {
    if (Object.prototype.hasOwnProperty.call(计, 项.状态)) 计[项.状态] += 1;
  }
  const 总数 = 结果列表.length;
  const 总结论 = 计.失败 > 0 ? '失败' : 计.通过 === 总数 ? '通过' : 计.通过 > 0 ? '部分通过' : '未完成';
  return { ...计, 总数, 总结论 };
}

export function 渲染总表(结果列表) {
  const 头 = '| 道 | 名称 | 状态 | 耗时(秒) | 指标 |\n| --- | --- | --- | --- | --- |';
  const 行 = 结果列表.map(项 => {
    const 指标 = 项.指标 && Object.keys(项.指标).length
      ? Object.entries(项.指标).map(([键, 值]) => `${键} ${值}`).join('，')
      : '—';
    return `| ${项.编号} | ${项.名称} | ${项.状态} | ${Number(项.耗时秒 ?? 0).toFixed(1)} | ${指标} |`;
  });
  const 汇 = 汇总(结果列表);
  return [头, ...行, '', `结论：${汇.总结论}（通过 ${汇.通过} / 失败 ${汇.失败} / 环境缺失 ${汇.环境缺失} / 跳过 ${汇.跳过}）`].join('\n');
}

export function 截取摘要(输出, 上限 = 40) {
  const 行们 = String(输出 ?? '').split(/\r?\n/).filter(行 => 行.trim().length > 0);
  if (行们.length <= 上限) return 行们.join('\n');
  return [...行们.slice(0, 上限), `…（还有 ${行们.length - 上限} 行）`].join('\n');
}
