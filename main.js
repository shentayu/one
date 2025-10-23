const { app, BrowserWindow, Menu, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const DatabaseManager = require('./src/database-manager');

// 保持对窗口对象的全局引用，避免被垃圾回收
let mainWindow;
let dbManager;

function createWindow() {
    // 创建浏览器窗口
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 1200,
        minHeight: 800,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
            enableRemoteModule: true
        },
        icon: path.join(__dirname, 'assets/icon.png'),
        title: '高炉铁水沟管理系统'
    });

    // 加载应用的 index.html
    mainWindow.loadFile('src/index.html');

    // 开发时打开开发者工具
    if (process.env.NODE_ENV === 'development') {
        mainWindow.webContents.openDevTools();
    }

    // 当窗口被关闭时发出
    mainWindow.on('closed', () => {
        mainWindow = null;
    });

    // 创建应用菜单
    createApplicationMenu();
}

// 创建应用菜单
function createApplicationMenu() {
    const template = [
        {
            label: '文件',
            submenu: [
                {
                    label: '导出数据',
                    accelerator: 'Ctrl+E',
                    click: () => {
                        mainWindow.webContents.send('export-data');
                    }
                },
                {
                    label: '导入数据',
                    accelerator: 'Ctrl+I',
                    click: () => {
                        mainWindow.webContents.send('import-data');
                    }
                },
                { type: 'separator' },
                {
                    label: '退出',
                    accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
                    click: () => {
                        app.quit();
                    }
                }
            ]
        },
        {
            label: '视图',
            submenu: [
                { role: 'reload', label: '重新加载' },
                { role: 'forceReload', label: '强制重新加载' },
                { role: 'toggleDevTools', label: '开发者工具' },
                { type: 'separator' },
                { role: 'resetZoom', label: '重置缩放' },
                { role: 'zoomIn', label: '放大' },
                { role: 'zoomOut', label: '缩小' },
                { type: 'separator' },
                { role: 'togglefullscreen', label: '切换全屏' }
            ]
        },
        {
            label: '帮助',
            submenu: [
                {
                    label: '关于',
                    click: () => {
                        dialog.showMessageBox(mainWindow, {
                            type: 'info',
                            title: '关于',
                            message: '高炉铁水沟管理系统',
                            detail: '版本 1.0.0\n冶金集团炼铁服务\n版权所有 © 2025'
                        });
                    }
                }
            ]
        }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
}

// 初始化数据库
async function initializeDatabase() {
    try {
        const userDataPath = app.getPath('userData');
        const dbPath = path.join(userDataPath, 'furnace-system.db');
        
        dbManager = new DatabaseManager(dbPath);
        await dbManager.initialize();
        
        console.log('数据库初始化成功');
    } catch (error) {
        console.error('数据库初始化失败:', error);
    }
}

// 当 Electron 完成初始化并准备创建浏览器窗口时调用此方法
app.whenReady().then(async () => {
    await initializeDatabase();
    createWindow();

    app.on('activate', () => {
        // 在 macOS 上，当单击 dock 图标并且没有其他窗口打开时，
        // 通常在应用程序中重新创建一个窗口。
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

// 当所有窗口关闭时退出应用
app.on('window-all-closed', () => {
    // 在 macOS 上，除非用户用 Cmd + Q 确定地退出，
    // 否则绝大部分应用及其菜单栏会保持激活。
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// IPC 通信处理
ipcMain.handle('get-furnaces', async () => {
    try {
        return await dbManager.getFurnaces();
    } catch (error) {
        console.error('获取高炉数据失败:', error);
        return [];
    }
});

ipcMain.handle('get-furnace-data-records', async (event, furnaceId) => {
    try {
        return await dbManager.getFurnaceDataRecords(furnaceId);
    } catch (error) {
        console.error('获取高炉数据记录失败:', error);
        return [];
    }
});

ipcMain.handle('add-furnace-data-record', async (event, recordData) => {
    try {
        return await dbManager.addFurnaceDataRecord(recordData);
    } catch (error) {
        console.error('添加数据记录失败:', error);
        throw error;
    }
});

ipcMain.handle('update-furnace-data-record', async (event, recordId, recordData) => {
    try {
        return await dbManager.updateFurnaceDataRecord(recordId, recordData);
    } catch (error) {
        console.error('更新数据记录失败:', error);
        throw error;
    }
});

ipcMain.handle('delete-furnace-data-record', async (event, recordId) => {
    try {
        return await dbManager.deleteFurnaceDataRecord(recordId);
    } catch (error) {
        console.error('删除数据记录失败:', error);
        throw error;
    }
});

ipcMain.handle('export-data', async () => {
    try {
        const data = await dbManager.exportAllData();
        const { filePath } = await dialog.showSaveDialog(mainWindow, {
            title: '导出数据',
            defaultPath: `高炉铁水沟数据备份_${new Date().toISOString().split('T')[0]}.json`,
            filters: [
                { name: 'JSON Files', extensions: ['json'] }
            ]
        });

        if (filePath) {
            fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
            return { success: true, message: '数据导出成功' };
        }
        return { success: false, message: '导出取消' };
    } catch (error) {
        console.error('导出数据失败:', error);
        return { success: false, message: '导出失败: ' + error.message };
    }
});

ipcMain.handle('import-data', async () => {
    try {
        const { filePaths } = await dialog.showOpenDialog(mainWindow, {
            title: '导入数据',
            filters: [
                { name: 'JSON Files', extensions: ['json'] }
            ],
            properties: ['openFile']
        });

        if (filePaths.length > 0) {
            const filePath = filePaths[0];
            const fileContent = fs.readFileSync(filePath, 'utf8');
            const data = JSON.parse(fileContent);
            
            await dbManager.importData(data);
            return { success: true, message: '数据导入成功' };
        }
        return { success: false, message: '导入取消' };
    } catch (error) {
        console.error('导入数据失败:', error);
        return { success: false, message: '导入失败: ' + error.message };
    }
});

ipcMain.handle('get-data-stats', async () => {
    try {
        return await dbManager.getDataStats();
    } catch (error) {
        console.error('获取数据统计失败:', error);
        return null;
    }
});

// 安全设置
app.on('web-contents-created', (event, contents) => {
    contents.on('new-window', (event, navigationUrl) => {
        event.preventDefault();
    });
});
