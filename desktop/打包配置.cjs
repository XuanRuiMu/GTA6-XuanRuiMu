module.exports = {
  appId: 'top.xuanruimu.gta6',
  productName: 'GTA6',
  copyright: 'GTA6 内测版',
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
    icon: 'public/图标/图标-512.png',
    artifactName: 'GTA6.exe'
  },
  portable: {
    artifactName: 'GTA6.exe',
    unpackDirName: 'GTA6'
  }
};
