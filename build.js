const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 开始构建高炉铁水沟管理系统...');

try {
    // 检查是否已安装依赖
    console.log('📦 检查依赖...');
    if (!fs.existsSync('node_modules')) {
        console.log('📦 安装依赖...');
        execSync('npm install', { stdio: 'inherit' });
    }

    // 创建必要的目录结构
    console.log('📁 创建目录结构...');
    const dirs = ['dist', 'assets', 'src'];
    dirs.forEach(dir => {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
    });

    // 复制图片资源到assets目录
    console.log('🖼️ 复制图片资源...');
    const imageFiles = [
        '001.png', '002.png', '003.jpg', '004.jpg', '005.jpg', '006.jpg',
        '20251011071307_20_6.jpg'
    ];
    
    imageFiles.forEach(file => {
        if (fs.existsSync(file)) {
            fs.copyFileSync(file, path.join('assets', file));
            console.log(`✅ 复制 ${file}`);
        }
    });

    // 构建应用
    console.log('🔨 构建应用...');
    execSync('npm run build', { stdio: 'inherit' });

    console.log('🎉 构建完成！');
    console.log('📂 输出目录: dist/');
    console.log('🚀 可执行文件已生成，可以直接运行');
    
} catch (error) {
    console.error('❌ 构建失败:', error.message);
    process.exit(1);
}
