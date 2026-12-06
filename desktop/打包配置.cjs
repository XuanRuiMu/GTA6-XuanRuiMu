module.exports = {
  appId: 'top.xuanruimu.gta6',
  productName: '侠盗猎车手',
  copyright: '© 燃烧之陨 玄锐暮',
  asar: true,
  compression: 'maximum',
  npmRebuild: false,
  directories: {
    output: 'dist/desktop'
  },
  files: [
    'desktop/**/*',
    'dist/client/**/*',
    'package.json',
    '!node_modules/**/*',
    '!**/*.map'
  ],
  extraMetadata: {
    main: 'desktop/主进程.cjs',
    dependencies: {}
  },
  win: {
    target: [{ target: 'portable', arch: ['x64'] }],
    icon: 'desktop/图标.ico',
    artifactName: 'GTA6.exe'
  },
  portable: {
    artifactName: 'GTA6.exe',
    unpackDirName: 'GTA6'
  }
};
