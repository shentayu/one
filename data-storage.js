// 高炉铁水沟管理系统 - 文件数据存储模块
class FileDataManager {
    constructor() {
        this.dataFileName = 'furnace-data.json';
        this.backupFileName = 'furnace-data-backup.json';
        this.initializeData();
    }

    // 初始化数据
    async initializeData() {
        try {
            let data = await this.loadDataFromFile();
            
            if (!data) {
                // 尝试从备份文件恢复
                data = await this.restoreFromBackup();
            }
            
            if (!data) {
                // 创建初始数据
                data = this.createInitialData();
                await this.saveDataToFile(data);
                console.log('创建初始数据成功');
            } else {
                console.log('数据加载成功，高炉数量:', data.furnaces.length);
            }
            
            return data;
        } catch (error) {
            console.error('初始化数据失败:', error);
            return this.createInitialData();
        }
    }

    // 创建初始数据
    createInitialData() {
        return {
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
            furnaceDataRecords: {},
            nextDataRecordId: 1
        };
    }

    // 从文件加载数据
    async loadDataFromFile() {
        try {
            const response = await fetch(this.dataFileName);
            if (response.ok) {
                const data = await response.json();
                if (this.validateData(data)) {
                    return data;
                }
            }
        } catch (error) {
            console.log('文件数据不存在或格式错误，将创建新数据');
        }
        return null;
    }

    // 保存数据到文件
    async saveDataToFile(data) {
        try {
            // 验证数据完整性
            if (!this.validateData(data)) {
                throw new Error('数据格式不正确');
            }
            
            // 创建备份
            await this.createBackup(data);
            
            // 保存主数据
            const dataStr = JSON.stringify(data, null, 2);
            const blob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = this.dataFileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            console.log('数据保存到文件成功');
            return true;
        } catch (error) {
            console.error('保存数据到文件失败:', error);
            return false;
        }
    }

    // 创建备份
    async createBackup(data) {
        try {
            const dataStr = JSON.stringify(data, null, 2);
            const blob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = this.backupFileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            console.log('数据备份创建成功');
        } catch (error) {
            console.error('创建备份失败:', error);
        }
    }

    // 从备份恢复
    async restoreFromBackup() {
        try {
            const response = await fetch(this.backupFileName);
            if (response.ok) {
                const data = await response.json();
                if (this.validateData(data)) {
                    await this.saveDataToFile(data);
                    console.log('从备份恢复数据成功');
                    return data;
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

    // 获取数据（同步版本，用于现有代码兼容）
    getData() {
        // 由于文件操作是异步的，这里返回一个空对象
        // 实际数据操作需要通过异步方法处理
        return this.createInitialData();
    }

    // 保存数据（同步版本，用于现有代码兼容）
    saveData(data) {
        // 异步保存数据
        this.saveDataToFile(data).catch(error => {
            console.error('保存数据失败:', error);
        });
        return true;
    }

    // 检查数据文件是否存在
    async checkDataFileExists() {
        try {
            const response = await fetch(this.dataFileName);
            return response.ok;
        } catch (error) {
            return false;
        }
    }

    // 获取当前数据（同步版本，用于应用初始化）
    async getCurrentData() {
        return await this.loadDataFromFile() || this.createInitialData();
    }

    // 重置数据
    async resetData() {
        try {
            const initialData = this.createInitialData();
            await this.saveDataToFile(initialData);
            console.log('数据重置成功');
            return true;
        } catch (error) {
            console.error('重置数据失败:', error);
            return false;
        }
    }

    // 获取数据统计信息
    async getDataStats() {
        const data = await this.loadDataFromFile() || this.createInitialData();
        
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
    async getFurnaces() {
        const data = await this.loadDataFromFile() || this.createInitialData();
        return data.furnaces;
    }

    // 根据ID获取高炉
    async getFurnaceById(id) {
        const furnaces = await this.getFurnaces();
        return furnaces.find(furnace => furnace.id === parseInt(id));
    }

    // 添加高炉
    async addFurnace(name) {
        const data = await this.loadDataFromFile() || this.createInitialData();
        const newFurnace = {
            id: data.nextFurnaceId,
            name: name,
            channels: {}
        };
        data.furnaces.push(newFurnace);
        data.nextFurnaceId++;
        await this.saveDataToFile(data);
        return newFurnace;
    }

    // 删除高炉
    async deleteFurnace(id) {
        const data = await this.loadDataFromFile() || this.createInitialData();
        data.furnaces = data.furnaces.filter(furnace => furnace.id !== parseInt(id));
        await this.saveDataToFile(data);
    }

    // 获取高炉的铁水沟
    async getChannels(furnaceId) {
        const furnace = await this.getFurnaceById(furnaceId);
        return furnace ? furnace.channels : {};
    }

    // 根据位置获取铁水沟
    async getChannelByPosition(furnaceId, position) {
        const channels = await this.getChannels(furnaceId);
        return channels[position] || null;
    }

    // 添加铁水沟
    async addChannel(furnaceId, position, channelData) {
        const data = await this.loadDataFromFile() || this.createInitialData();
        const furnace = data.furnaces.find(f => f.id === parseInt(furnaceId));
        
        if (furnace) {
            const newChannel = {
                id: data.nextChannelId,
                position: position,
                channelNumber: channelData.channelNumber || '',
                ironOutput: parseFloat(channelData.ironOutput),
                buildDate: channelData.buildDate,
                maintenanceDate: channelData.maintenanceDate,
                status: channelData.status || 'online'
            };
            
            furnace.channels[position] = newChannel;
            data.nextChannelId++;
            await this.saveDataToFile(data);
            return newChannel;
        }
        return null;
    }

    // 更新铁水沟
    async updateChannel(furnaceId, channelId, channelData) {
        const data = await this.loadDataFromFile() || this.createInitialData();
        const furnace = data.furnaces.find(f => f.id === parseInt(furnaceId));
        
        if (furnace) {
            for (const [position, channel] of Object.entries(furnace.channels)) {
                if (channel.id === parseInt(channelId)) {
                    channel.channelNumber = channelData.channelNumber;
                    channel.ironOutput = parseFloat(channelData.ironOutput);
                    channel.buildDate = channelData.buildDate;
                    channel.maintenanceDate = channelData.maintenanceDate;
                    channel.status = channelData.status;
                    await this.saveDataToFile(data);
                    return channel;
                }
            }
        }
        return null;
    }

    // 删除铁水沟
    async deleteChannel(furnaceId, channelId) {
        const data = await this.loadDataFromFile() || this.createInitialData();
        const furnace = data.furnaces.find(f => f.id === parseInt(furnaceId));
        
        if (furnace) {
            for (const [position, channel] of Object.entries(furnace.channels)) {
                if (channel.id === parseInt(channelId)) {
                    delete furnace.channels[position];
                    await this.saveDataToFile(data);
                    return true;
                }
            }
        }
        return false;
    }

    // 获取所有位置
    getAllPositions(furnaceId = null) {
        if (furnaceId === 5 || furnaceId === 6) {
            return ['top-left', 'top-right', 'bottom-right'];
        }
        return ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
    }

    // 格式化日期显示
    formatDate(dateString) {
        if (!dateString) return '未设置';
        const date = new Date(dateString);
        return date.toLocaleDateString('zh-CN');
    }

    // 格式化日期时间显示
    formatDateTime(dateTimeString) {
        if (!dateTimeString) return '未设置';
        const date = new Date(dateTimeString);
        return date.toLocaleDateString('zh-CN');
    }

    // 高炉数据记录管理
    async getFurnaceDataRecords(furnaceId) {
        const data = await this.loadDataFromFile() || this.createInitialData();
        if (!data.furnaceDataRecords) {
            data.furnaceDataRecords = {};
        }
        if (!data.furnaceDataRecords[furnaceId]) {
            data.furnaceDataRecords[furnaceId] = [];
        }
        return data.furnaceDataRecords[furnaceId];
    }

    // 添加高炉数据记录
    async addFurnaceDataRecord(furnaceId, recordData) {
        const data = await this.loadDataFromFile() || this.createInitialData();
        if (!data.furnaceDataRecords) {
            data.furnaceDataRecords = {};
        }
        if (!data.furnaceDataRecords[furnaceId]) {
            data.furnaceDataRecords[furnaceId] = [];
        }
        
        const channelNumber = this.getChannelNumberFromFurnace(furnaceId, recordData);
        
        const newRecord = {
            id: data.nextDataRecordId || 1,
            furnaceId: parseInt(furnaceId),
            channelNumber: channelNumber,
            status: 'online',
            onlineTime: recordData.onlineTime,
            ironThroughput: parseFloat(recordData.ironThroughput),
            offlineTime: recordData.offlineTime,
            reason: recordData.reason,
            ironLine: recordData.ironLine,
            ironReturn: recordData.ironReturn,
            slagLine: recordData.slagLine,
            slagReturn: recordData.slagReturn,
            slagChannel: recordData.slagChannel,
            ramming: recordData.ramming,
            spraying: recordData.spraying,
            ironHook: recordData.ironHook,
            bigGateBlock: recordData.bigGateBlock,
            createdAt: new Date().toISOString()
        };
        
        data.furnaceDataRecords[furnaceId].push(newRecord);
        data.nextDataRecordId = (data.nextDataRecordId || 1) + 1;
        await this.saveDataToFile(data);
        return newRecord;
    }

    // 根据高炉和记录数据获取铁水沟号
    getChannelNumberFromFurnace(furnaceId, recordData) {
        if (window.currentSelectedChannel) {
            return window.currentSelectedChannel;
        }
        if (recordData.channelNumber) {
            return recordData.channelNumber;
        }
        return '';
    }

    // 更新高炉数据记录
    async updateFurnaceDataRecord(furnaceId, recordId, recordData) {
        const data = await this.loadDataFromFile() || this.createInitialData();
        if (!data.furnaceDataRecords || !data.furnaceDataRecords[furnaceId]) {
            return null;
        }
        
        const recordIndex = data.furnaceDataRecords[furnaceId].findIndex(record => record.id === parseInt(recordId));
        if (recordIndex !== -1) {
            data.furnaceDataRecords[furnaceId][recordIndex] = {
                ...data.furnaceDataRecords[furnaceId][recordIndex],
                onlineTime: recordData.onlineTime,
                ironThroughput: parseFloat(recordData.ironThroughput),
                offlineTime: recordData.offlineTime,
                reason: recordData.reason,
                ironLine: recordData.ironLine,
                ironReturn: recordData.ironReturn,
                slagLine: recordData.slagLine,
                slagReturn: recordData.slagReturn,
                slagChannel: recordData.slagChannel,
                ramming: recordData.ramming,
                spraying: recordData.spraying,
                ironHook: recordData.ironHook,
                bigGateBlock: recordData.bigGateBlock,
                updatedAt: new Date().toISOString()
            };
            
            await this.saveDataToFile(data);
            return data.furnaceDataRecords[furnaceId][recordIndex];
        }
        return null;
    }

    // 删除高炉数据记录
    async deleteFurnaceDataRecord(furnaceId, recordId) {
        const data = await this.loadDataFromFile() || this.createInitialData();
        if (!data.furnaceDataRecords || !data.furnaceDataRecords[furnaceId]) {
            return false;
        }
        
        const recordIndex = data.furnaceDataRecords[furnaceId].findIndex(record => record.id === parseInt(recordId));
        if (recordIndex !== -1) {
            data.furnaceDataRecords[furnaceId].splice(recordIndex, 1);
            await this.saveDataToFile(data);
            return true;
        }
        return false;
    }

    // 获取高炉数据记录
    async getFurnaceDataRecord(furnaceId, recordId) {
        const records = await this.getFurnaceDataRecords(furnaceId);
        return records.find(record => record.id === parseInt(recordId)) || null;
    }

    // 获取铁水沟的最新数据记录
    async getLatestChannelDataRecord(furnaceId, channelNumber) {
        const records = await this.getFurnaceDataRecords(furnaceId);
        const channelRecords = records.filter(record => record.channelNumber === channelNumber);
        
        if (channelRecords.length === 0) {
            return null;
        }
        
        return channelRecords.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
    }

    // 更新高炉数据记录状态
    async updateFurnaceDataRecordStatus(furnaceId, recordId, newStatus) {
        const data = await this.loadDataFromFile() || this.createInitialData();
        if (!data.furnaceDataRecords || !data.furnaceDataRecords[furnaceId]) {
            return null;
        }
        
        const recordIndex = data.furnaceDataRecords[furnaceId].findIndex(record => record.id === parseInt(recordId));
        if (recordIndex !== -1) {
            data.furnaceDataRecords[furnaceId][recordIndex].status = newStatus;
            data.furnaceDataRecords[furnaceId][recordIndex].updatedAt = new Date().toISOString();
            
            await this.saveDataToFile(data);
            return data.furnaceDataRecords[furnaceId][recordIndex];
        }
        return null;
    }
}

// 创建全局文件数据管理器实例
const fileDataManager = new FileDataManager();
