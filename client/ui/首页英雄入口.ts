import './首页英雄.css';
import { 安装首页英雄 } from './首页英雄.js';
import { 确保语言载入 } from '../locales/index.js';

void 确保语言载入().then(() => { 安装首页英雄(); });
