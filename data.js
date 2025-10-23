// 高炉铁水沟管理系统 - 数据存储模块
class DataManager {
    constructor() {
        this.storageKey = 'furnaceSystemData';
        this.backupKey = 'furnaceSystemData_backup';
        this.initializeData();
    }

    // 初始化数据
    initializeData() {
        let data = this.getData();
        
        if (!data) {
            // 尝试从备份恢复数据
            data = this.restoreFromBackup();
        }
        
        if (!data) {
            // 创建初始的6座高炉数据
            const initialData = {
                furnaces: [
                    { id: 1, name: '1号高炉', channels: {} },
                    { id: 2, name: '2号高炉', channels: {} },
                    { id: 3, name: '3号高炉', channels: {} },
                    { id: 4, name: '4号高炉', channels: {} },
                    { id: 5, name: '5号高炉', channels: {} },
                    { id: 6, name: '11号高炉', channels: {} }
                ],
                nextFurnaceId: 7,
                nextChannelId: 1,
                furnaceDataRecords: {}, // 初始化数据记录存储
                nextDataRecordId: 1     // 初始化数据记录ID
            };
            this.saveData(initialData);
            console.log('创建初始数据成功');
        } else {
            console.log('数据加载成功，高炉数量:', data.furnaces.length);
        }
    }

    // 获取所有数据（带错误处理）
    getData() {
        try {
            const data = localStorage.getItem(this.storageKey);
            if (data) {
                const parsedData = JSON.parse(data);
                // 验证数据完整性
                if (this.validateData(parsedData)) {
                    return parsedData;
                } else {
                    console.warn('数据验证失败，尝试从备份恢复');
                    return this.restoreFromBackup();
                }
            }
        } catch (error) {
            console.error('获取数据失败:', error);
            // 尝试从备份恢复
            return this.restoreFromBackup();
        }
        return null;
    }

    // 保存数据（带备份）
    saveData(data) {
        try {
            // 验证数据完整性
            if (!this.validateData(data)) {
                throw new Error('数据格式不正确');
            }
            
            // 创建备份
            this.createBackup(data);
            
            // 保存主数据
            localStorage.setItem(this.storageKey, JSON.stringify(data));
            console.log('数据保存成功');
            return true;
        } catch (error) {
            console.error('保存数据失败:', error);
            return false;
        }
    }

    // 创建数据备份
    createBackup(data) {
        try {
            localStorage.setItem(this.backupKey, JSON.stringify(data));
            console.log('数据备份创建成功');
        } catch (error) {
            console.error('创建备份失败:', error);
        }
    }

    // 从备份恢复数据
    restoreFromBackup() {
        try {
            const backupData = localStorage.getItem(this.backupKey);
            if (backupData) {
                const parsedData = JSON.parse(backupData);
                if (this.validateData(parsedData)) {
                    // 恢复备份数据到主存储
                    localStorage.setItem(this.storageKey, backupData);
                    console.log('从备份恢复数据成功');
                    return parsedData;
                }
            }
        } catch (error) {
            console.error('从备份恢复数据失败:', error);
        }
        return null;
    }

    // 验证数据完整性
    validateData(data) {
        return data && 
               Array.isArray(data.furnaces) &&
               typeof data.nextFurnaceId === 'number' &&
               typeof data.nextChannelId === 'number' &&
               (data.furnaceDataRecords === undefined || typeof data.furnaceDataRecords === 'object') &&
               (data.nextDataRecordId === undefined || typeof data.nextDataRecordId === 'number');
    }

    // 强制重置数据（仅用于调试）
    resetData() {
        try {
            localStorage.removeItem(this.storageKey);
            localStorage.removeItem(this.backupKey);
            console.log('数据重置成功');
            return true;
        } catch (error) {
            console.error('重置数据失败:', error);
            return false;
        }
    }

    // 获取数据统计信息
    getDataStats() {
        const data = this.getData();
        if (!data) return null;
        
        return {
            furnaceCount: data.furnaces.length,
            totalChannels: data.furnaces.reduce((total, furnace) => 
                total + Object.keys(furnace.channels || {}).length, 0),
            totalRecords: Object.values(data.furnaceDataRecords || {}).reduce((total, records) => 
                total + records.length, 0),
            nextFurnaceId: data.nextFurnaceId,
            nextChannelId: data.nextChannelId,
            nextDataRecordId: data.nextDataRecordId || 1
        };
    }

    // 获取所有高炉
    getFurnaces() {
        const data = this.getData();
        return data ? data.furnaces : [];
    }

    // 根据ID获取高炉
    getFurnaceById(id) {
        const furnaces = this.getFurnaces();
        return furnaces.find(furnace => furnace.id === parseInt(id));
    }

    // 添加高炉
    addFurnace(name) {
        const data = this.getData();
        const newFurnace = {
            id: data.nextFurnaceId,
            name: name,
            channels: {}
        };
        data.furnaces.push(newFurnace);
        data.nextFurnaceId++;
        this.saveData(data);
        return newFurnace;
    }

    // 删除高炉
    deleteFurnace(id) {
        const data = this.getData();
        data.furnaces = data.furnaces.filter(furnace => furnace.id !== parseInt(id));
        this.saveData(data);
    }

    // 获取高炉的铁水沟
    getChannels(furnaceId) {
        const furnace = this.getFurnaceById(furnaceId);
        return furnace ? furnace.channels : {};
    }

    // 根据位置获取铁水沟
    getChannelByPosition(furnaceId, position) {
        const channels = this.getChannels(furnaceId);
        return channels[position] || null;
    }

    // 添加铁水沟
    addChannel(furnaceId, position, channelData) {
        const data = this.getData();
        const furnace = data.furnaces.find(f => f.id === parseInt(furnaceId));
        
        if (furnace) {
            const newChannel = {
                id: data.nextChannelId,
                position: position,
                channelNumber: channelData.channelNumber || '',
                ironOutput: channelData.ironOutput ? parseFloat(channelData.ironOutput) : null,
                buildDate: channelData.buildDate || '',
                maintenanceDate: channelData.maintenanceDate || '',
                status: channelData.status || 'online'
            };
            
            furnace.channels[position] = newChannel;
            data.nextChannelId++;
            this.saveData(data);
            return newChannel;
        }
        return null;
    }

    // 更新铁水沟
    updateChannel(furnaceId, channelId, channelData) {
        const data = this.getData();
        const furnace = data.furnaces.find(f => f.id === parseInt(furnaceId));
        
        if (furnace) {
            // 找到对应的铁水沟
            for (const [position, channel] of Object.entries(furnace.channels)) {
                if (channel.id === parseInt(channelId)) {
                    channel.channelNumber = channelData.channelNumber;
                    channel.ironOutput = channelData.ironOutput ? parseFloat(channelData.ironOutput) : null;
                    channel.buildDate = channelData.buildDate || '';
                    channel.maintenanceDate = channelData.maintenanceDate || '';
                    channel.status = channelData.status;
                    this.saveData(data);
                    return channel;
                }
            }
        }
        return null;
    }

    // 删除铁水沟
    deleteChannel(furnaceId, channelId) {
        const data = this.getData();
        const furnace = data.furnaces.find(f => f.id === parseInt(furnaceId));
        
        if (furnace) {
            for (const [position, channel] of Object.entries(furnace.channels)) {
                if (channel.id === parseInt(channelId)) {
                    delete furnace.channels[position];
                    this.saveData(data);
                    return true;
                }
            }
        }
        return false;
    }

    // 获取所有位置
    getAllPositions(furnaceId = null) {
        // 5号和6号高炉只有3个位置：左上、右上、右下
        if (furnaceId === 5 || furnaceId === 6) {
            return ['top-left', 'top-right', 'bottom-right'];
        }
        return ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
    }

    // 获取位置显示名称
    getPositionDisplayName(position) {
        const positionNames = {
            'top-left': '左上',
            'top-right': '右上', 
            'bottom-left': '左下',
            'bottom-right': '右下'
        };
        return positionNames[position] || position;
    }

    // 格式化日期显示
    formatDate(dateString) {
        if (!dateString) return '未设置';
        const date = new Date(dateString);
        return date.toLocaleDateString('zh-CN');
    }

    // 检查位置是否可用
    isPositionAvailable(furnaceId, position) {
        const channel = this.getChannelByPosition(furnaceId, position);
        return !channel;
    }

    // 获取高炉可用的位置
    getAvailablePositions(furnaceId) {
        const allPositions = this.getAllPositions();
        return allPositions.filter(position => this.isPositionAvailable(furnaceId, position));
    }

    // 高炉数据记录管理
    // 获取高炉的所有数据记录
    getFurnaceDataRecords(furnaceId) {
        const data = this.getData();
        if (!data.furnaceDataRecords) {
            data.furnaceDataRecords = {};
        }
        if (!data.furnaceDataRecords[furnaceId]) {
            data.furnaceDataRecords[furnaceId] = [];
        }
        return data.furnaceDataRecords[furnaceId];
    }

    // 添加高炉数据记录
    addFurnaceDataRecord(furnaceId, recordData) {
        const data = this.getData();
        if (!data.furnaceDataRecords) {
            data.furnaceDataRecords = {};
        }
        if (!data.furnaceDataRecords[furnaceId]) {
            data.furnaceDataRecords[furnaceId] = [];
        }
        
        // 根据点击的铁水沟确定铁水沟号
        const channelNumber = this.getChannelNumberFromFurnace(furnaceId, recordData);
        
        // 将万吨转换为吨存储（1万吨 = 10000吨）
        const ironThroughputInTons = recordData.ironThroughput ? parseFloat(recordData.ironThroughput) * 10000 : null;
        
        const newRecord = {
            id: data.nextDataRecordId || 1,
            furnaceId: parseInt(furnaceId),
            channelNumber: channelNumber,
            status: 'online', // 默认状态为上线
            onlineTime: recordData.onlineTime || '',
            ironThroughput: ironThroughputInTons,
            offlineTime: recordData.offlineTime || '',
            reason: recordData.reason || '',
            ironLine: recordData.ironLine || '',
            ironReturn: recordData.ironReturn || '',
            slagLine: recordData.slagLine || '',
            slagReturn: recordData.slagReturn || '',
            slagChannel: recordData.slagChannel || '',
            ramming: recordData.ramming || '',
            spraying: recordData.spraying || '',
            ironHook: recordData.ironHook || '',
            bigGateBlock: recordData.bigGateBlock || '',
            createdAt: new Date().toISOString()
        };
        
        data.furnaceDataRecords[furnaceId].push(newRecord);
        data.nextDataRecordId = (data.nextDataRecordId || 1) + 1;
        this.saveData(data);
        return newRecord;
    }

    // 根据高炉和记录数据获取铁水沟号
    getChannelNumberFromFurnace(furnaceId, recordData) {
        // 从全局变量获取当前筛选的铁水沟号
        if (window.currentSelectedChannel) {
            return window.currentSelectedChannel;
        }
        
        // 如果没有全局变量，尝试从记录数据中获取
        if (recordData.channelNumber) {
            return recordData.channelNumber;
        }
        
        // 如果没有指定铁水沟号，返回空字符串，让前端处理
        return '';
    }

    // 更新高炉数据记录
    updateFurnaceDataRecord(furnaceId, recordId, recordData) {
        const data = this.getData();
        if (!data.furnaceDataRecords || !data.furnaceDataRecords[furnaceId]) {
            return null;
        }
        
        const recordIndex = data.furnaceDataRecords[furnaceId].findIndex(record => record.id === parseInt(recordId));
        if (recordIndex !== -1) {
            // 将万吨转换为吨存储（1万吨 = 10000吨）
            const ironThroughputInTons = recordData.ironThroughput ? parseFloat(recordData.ironThroughput) * 10000 : null;
            
            data.furnaceDataRecords[furnaceId][recordIndex] = {
                ...data.furnaceDataRecords[furnaceId][recordIndex],
                onlineTime: recordData.onlineTime || '',
                ironThroughput: ironThroughputInTons,
                offlineTime: recordData.offlineTime || '',
                reason: recordData.reason || '',
                ironLine: recordData.ironLine || '',
                ironReturn: recordData.ironReturn || '',
                slagLine: recordData.slagLine || '',
                slagReturn: recordData.slagReturn || '',
                slagChannel: recordData.slagChannel || '',
                ramming: recordData.ramming || '',
                spraying: recordData.spraying || '',
                ironHook: recordData.ironHook || '',
                bigGateBlock: recordData.bigGateBlock || '',
                updatedAt: new Date().toISOString()
            };
            
            this.saveData(data);
            return data.furnaceDataRecords[furnaceId][recordIndex];
        }
        return null;
    }

    // 删除高炉数据记录
    deleteFurnaceDataRecord(furnaceId, recordId) {
        const data = this.getData();
        if (!data.furnaceDataRecords || !data.furnaceDataRecords[furnaceId]) {
            return false;
        }
        
        const recordIndex = data.furnaceDataRecords[furnaceId].findIndex(record => record.id === parseInt(recordId));
        if (recordIndex !== -1) {
            data.furnaceDataRecords[furnaceId].splice(recordIndex, 1);
            this.saveData(data);
            return true;
        }
        return false;
    }

    // 获取高炉数据记录
    getFurnaceDataRecord(furnaceId, recordId) {
        const records = this.getFurnaceDataRecords(furnaceId);
        return records.find(record => record.id === parseInt(recordId)) || null;
    }

    // 格式化日期时间显示
    formatDateTime(dateTimeString) {
        if (!dateTimeString) return '未设置';
        const date = new Date(dateTimeString);
        return date.toLocaleDateString('zh-CN');
    }

    // 获取铁水沟的最新数据记录
    getLatestChannelDataRecord(furnaceId, channelNumber) {
        const records = this.getFurnaceDataRecords(furnaceId);
        const channelRecords = records.filter(record => record.channelNumber === channelNumber);
        
        if (channelRecords.length === 0) {
            return null;
        }
        
        // 按创建时间降序排序，返回最新的记录
        return channelRecords.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
    }

    // 获取所有铁水沟的最新数据记录
    getAllLatestChannelDataRecords(furnaceId) {
        const records = this.getFurnaceDataRecords(furnaceId);
        const latestRecords = {};
        
        // 按铁水沟号分组，获取每个铁水沟的最新记录
        records.forEach(record => {
            const channelNumber = record.channelNumber;
            if (!latestRecords[channelNumber] || new Date(record.createdAt) > new Date(latestRecords[channelNumber].createdAt)) {
                latestRecords[channelNumber] = record;
            }
        });
        
        return latestRecords;
    }

    // 更新高炉数据记录状态
    updateFurnaceDataRecordStatus(furnaceId, recordId, newStatus) {
        const data = this.getData();
        if (!data.furnaceDataRecords || !data.furnaceDataRecords[furnaceId]) {
            return null;
        }
        
        const recordIndex = data.furnaceDataRecords[furnaceId].findIndex(record => record.id === parseInt(recordId));
        if (recordIndex !== -1) {
            data.furnaceDataRecords[furnaceId][recordIndex].status = newStatus;
            data.furnaceDataRecords[furnaceId][recordIndex].updatedAt = new Date().toISOString();
            
            this.saveData(data);
            return data.furnaceDataRecords[furnaceId][recordIndex];
        }
        return null;
    }
}

// 创建全局数据管理器实例
const dataManager = new DataManager();
