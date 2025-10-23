const sqlite3 = require('sqlite3').verbose();
const CryptoJS = require('crypto-js');

class DatabaseManager {
    constructor(dbPath) {
        this.dbPath = dbPath;
        this.db = null;
        this.encryptionKey = 'metallurgy-furnace-system-2025'; // 实际应用中应该使用更安全的密钥管理
    }

    // 初始化数据库
    async initialize() {
        return new Promise((resolve, reject) => {
            this.db = new sqlite3.Database(this.dbPath, (err) => {
                if (err) {
                    console.error('数据库连接失败:', err);
                    reject(err);
                    return;
                }
                console.log('数据库连接成功');

                // 创建表结构
                this.createTables()
                    .then(() => resolve())
                    .catch(reject);
            });
        });
    }

    // 创建数据表
    async createTables() {
        return new Promise((resolve, reject) => {
            // 高炉表
            const createFurnacesTable = `
                CREATE TABLE IF NOT EXISTS furnaces (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `;

            // 铁水沟表
            const createChannelsTable = `
                CREATE TABLE IF NOT EXISTS channels (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    furnace_id INTEGER NOT NULL,
                    channel_number TEXT NOT NULL,
                    position TEXT NOT NULL,
                    iron_output REAL DEFAULT 0,
                    build_date TEXT,
                    maintenance_date TEXT,
                    status TEXT DEFAULT 'online',
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (furnace_id) REFERENCES furnaces (id)
                )
            `;

            // 数据记录表
            const createDataRecordsTable = `
                CREATE TABLE IF NOT EXISTS data_records (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    furnace_id INTEGER NOT NULL,
                    channel_number TEXT NOT NULL,
                    status TEXT DEFAULT 'online',
                    online_time TEXT NOT NULL,
                    iron_throughput REAL NOT NULL,
                    offline_time TEXT,
                    reason TEXT,
                    iron_line TEXT,
                    iron_return TEXT,
                    slag_line TEXT,
                    slag_return TEXT,
                    slag_channel TEXT,
                    ramming TEXT,
                    spraying TEXT,
                    iron_hook TEXT,
                    big_gate_block TEXT,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (furnace_id) REFERENCES furnaces (id)
                )
            `;

            this.db.serialize(() => {
                this.db.run(createFurnacesTable, (err) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                });

                this.db.run(createChannelsTable, (err) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                });

                this.db.run(createDataRecordsTable, (err) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    
                    // 初始化默认数据
                    this.initializeDefaultData()
                        .then(resolve)
                        .catch(reject);
                });
            });
        });
    }

    // 初始化默认数据
    async initializeDefaultData() {
        return new Promise((resolve, reject) => {
            // 检查是否已有数据
            this.db.get('SELECT COUNT(*) as count FROM furnaces', (err, row) => {
                if (err) {
                    reject(err);
                    return;
                }

                if (row.count === 0) {
                    // 插入默认高炉数据
                    const defaultFurnaces = [
                        { name: '1号高炉' },
                        { name: '2号高炉' },
                        { name: '3号高炉' },
                        { name: '4号高炉' },
                        { name: '5号高炉' },
                        { name: '11号高炉' }
                    ];

                    const stmt = this.db.prepare('INSERT INTO furnaces (name) VALUES (?)');
                    defaultFurnaces.forEach(furnace => {
                        stmt.run(furnace.name);
                    });
                    stmt.finalize();

                    console.log('默认高炉数据初始化完成');
                }
                resolve();
            });
        });
    }

    // 加密数据
    encryptData(data) {
        return CryptoJS.AES.encrypt(JSON.stringify(data), this.encryptionKey).toString();
    }

    // 解密数据
    decryptData(encryptedData) {
        try {
            const bytes = CryptoJS.AES.decrypt(encryptedData, this.encryptionKey);
            return JSON.parse(bytes.toString(CryptoJS.enc.Utf8));
        } catch (error) {
            console.error('数据解密失败:', error);
            return null;
        }
    }

    // 获取所有高炉
    async getFurnaces() {
        return new Promise((resolve, reject) => {
            this.db.all('SELECT * FROM furnaces ORDER BY id', (err, rows) => {
                if (err) {
                    reject(err);
                    return;
                }
                resolve(rows);
            });
        });
    }

    // 获取高炉数据记录
    async getFurnaceDataRecords(furnaceId) {
        return new Promise((resolve, reject) => {
            this.db.all(
                'SELECT * FROM data_records WHERE furnace_id = ? ORDER BY created_at DESC',
                [furnaceId],
                (err, rows) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve(rows);
                }
            );
        });
    }

    // 添加数据记录
    async addFurnaceDataRecord(recordData) {
        return new Promise((resolve, reject) => {
            const {
                furnaceId,
                channelNumber,
                onlineTime,
                ironThroughput,
                offlineTime,
                reason,
                ironLine,
                ironReturn,
                slagLine,
                slagReturn,
                slagChannel,
                ramming,
                spraying,
                ironHook,
                bigGateBlock
            } = recordData;

            const stmt = this.db.prepare(`
                INSERT INTO data_records (
                    furnace_id, channel_number, online_time, iron_throughput, offline_time,
                    reason, iron_line, iron_return, slag_line, slag_return, slag_channel,
                    ramming, spraying, iron_hook, big_gate_block
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `);

            stmt.run(
                furnaceId,
                channelNumber,
                onlineTime,
                ironThroughput,
                offlineTime,
                reason,
                ironLine,
                ironReturn,
                slagLine,
                slagReturn,
                slagChannel,
                ramming,
                spraying,
                ironHook,
                bigGateBlock,
                function(err) {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve({ id: this.lastID, ...recordData });
                }
            );
            stmt.finalize();
        });
    }

    // 更新数据记录
    async updateFurnaceDataRecord(recordId, recordData) {
        return new Promise((resolve, reject) => {
            const {
                onlineTime,
                ironThroughput,
                offlineTime,
                reason,
                ironLine,
                ironReturn,
                slagLine,
                slagReturn,
                slagChannel,
                ramming,
                spraying,
                ironHook,
                bigGateBlock
            } = recordData;

            const stmt = this.db.prepare(`
                UPDATE data_records SET
                    online_time = ?, iron_throughput = ?, offline_time = ?,
                    reason = ?, iron_line = ?, iron_return = ?, slag_line = ?,
                    slag_return = ?, slag_channel = ?, ramming = ?, spraying = ?,
                    iron_hook = ?, big_gate_block = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            `);

            stmt.run(
                onlineTime,
                ironThroughput,
                offlineTime,
                reason,
                ironLine,
                ironReturn,
                slagLine,
                slagReturn,
                slagChannel,
                ramming,
                spraying,
                ironHook,
                bigGateBlock,
                recordId,
                function(err) {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve({ id: recordId, ...recordData });
                }
            );
            stmt.finalize();
        });
    }

    // 删除数据记录
    async deleteFurnaceDataRecord(recordId) {
        return new Promise((resolve, reject) => {
            this.db.run('DELETE FROM data_records WHERE id = ?', [recordId], function(err) {
                if (err) {
                    reject(err);
                    return;
                }
                resolve({ success: true, deletedId: recordId });
            });
        });
    }

    // 获取数据统计
    async getDataStats() {
        return new Promise((resolve, reject) => {
            const stats = {};

            // 获取高炉数量
            this.db.get('SELECT COUNT(*) as furnaceCount FROM furnaces', (err, row) => {
                if (err) {
                    reject(err);
                    return;
                }
                stats.furnaceCount = row.furnaceCount;

                // 获取铁水沟数量
                this.db.get('SELECT COUNT(*) as channelCount FROM channels', (err, row) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    stats.channelCount = row.channelCount;

                    // 获取数据记录数量
                    this.db.get('SELECT COUNT(*) as recordCount FROM data_records', (err, row) => {
                        if (err) {
                            reject(err);
                            return;
                        }
                        stats.recordCount = row.recordCount;

                        resolve(stats);
                    });
                });
            });
        });
    }

    // 导出所有数据
    async exportAllData() {
        return new Promise((resolve, reject) => {
            const exportData = {
                furnaces: [],
                channels: [],
                dataRecords: [],
                exportTime: new Date().toISOString()
            };

            // 获取高炉数据
            this.db.all('SELECT * FROM furnaces', (err, furnaces) => {
                if (err) {
                    reject(err);
                    return;
                }
                exportData.furnaces = furnaces;

                // 获取铁水沟数据
                this.db.all('SELECT * FROM channels', (err, channels) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    exportData.channels = channels;

                    // 获取数据记录
                    this.db.all('SELECT * FROM data_records', (err, dataRecords) => {
                        if (err) {
                            reject(err);
                            return;
                        }
                        exportData.dataRecords = dataRecords;

                        resolve(exportData);
                    });
                });
            });
        });
    }

    // 导入数据
    async importData(data) {
        return new Promise((resolve, reject) => {
            this.db.serialize(() => {
                // 清空现有数据
                this.db.run('DELETE FROM data_records');
                this.db.run('DELETE FROM channels');
                this.db.run('DELETE FROM furnaces');

                // 导入高炉数据
                const furnaceStmt = this.db.prepare('INSERT INTO furnaces (id, name) VALUES (?, ?)');
                data.furnaces.forEach(furnace => {
                    furnaceStmt.run(furnace.id, furnace.name);
                });
                furnaceStmt.finalize();

                // 导入铁水沟数据
                const channelStmt = this.db.prepare(`
                    INSERT INTO channels (id, furnace_id, channel_number, position, iron_output, build_date, maintenance_date, status)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                `);
                data.channels.forEach(channel => {
                    channelStmt.run(
                        channel.id,
                        channel.furnace_id,
                        channel.channel_number,
                        channel.position,
                        channel.iron_output,
                        channel.build_date,
                        channel.maintenance_date,
                        channel.status
                    );
                });
                channelStmt.finalize();

                // 导入数据记录
                const recordStmt = this.db.prepare(`
                    INSERT INTO data_records (
                        id, furnace_id, channel_number, status, online_time, iron_throughput,
                        offline_time, reason, iron_line, iron_return, slag_line, slag_return,
                        slag_channel, ramming, spraying, iron_hook, big_gate_block, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `);
                data.dataRecords.forEach(record => {
                    recordStmt.run(
                        record.id,
                        record.furnace_id,
                        record.channel_number,
                        record.status,
                        record.online_time,
                        record.iron_throughput,
                        record.offline_time,
                        record.reason,
                        record.iron_line,
                        record.iron_return,
                        record.slag_line,
                        record.slag_return,
                        record.slag_channel,
                        record.ramming,
                        record.spraying,
                        record.iron_hook,
                        record.big_gate_block,
                        record.created_at
                    );
                });
                recordStmt.finalize();

                resolve({ success: true, message: '数据导入成功' });
            });
        });
    }

    // 关闭数据库连接
    close() {
        if (this.db) {
            this.db.close();
        }
    }
}

module.exports = DatabaseManager;
