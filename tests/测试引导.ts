const 测试密钥 = 'test-secret';
const 测试库路径 = ':memory:';

if (!process.env.GTA6_JWT_SECRET) process.env.GTA6_JWT_SECRET = 测试密钥;
if (!process.env.GTA6_SQLITE_PATH) process.env.GTA6_SQLITE_PATH = 测试库路径;

export const 引导测试密钥 = 测试密钥;
export const 引导测试库路径 = 测试库路径;
