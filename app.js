// 高炉铁水沟管理系统 - 完整版本
class FurnaceSystemApp {
    constructor() {
        this.currentEditingChannel = null;
        this.currentSlide = 0;
        this.furnaces = [];
        this.autoScrollInterval = null;
        this.currentEditingDataRecord = null;
        this.currentFurnaceId = null;
        // 分页相关属性
        this.currentPage = 1;
        this.pageSize = 20;
        this.totalPages = 1;
        this.filteredRecords = [];
        this.initializeApp();
    }

    // 初始化应用
    async initializeApp() {
        console.log('开始初始化应用...');
        try {
            // 使用文件数据管理器
            this.furnaces = await fileDataManager.getFurnaces();
            this.bindEvents();
            this.renderCarousel();
            this.startAutoScroll();
            
            // 设置初始开关状态为开启
            const toggleSwitch = document.getElementById('toggleSwitch');
            if (toggleSwitch) {
                toggleSwitch.classList.add('active');
            }
            
            console.log('应用初始化完成');
        } catch (error) {
            console.error('初始化应用时出错:', error);
            this.showErrorMessage('系统初始化失败: ' + error.message);
        }
    }

    // 绑定事件
    bindEvents() {
        try {
            // 表单提交
            const editForm = document.getElementById('editChannelForm');
            if (editForm) {
                editForm.addEventListener('submit', (e) => this.handleEditChannel(e));
            }

            // 删除铁水沟
            const deleteBtn = document.getElementById('deleteChannel');
            if (deleteBtn) {
                deleteBtn.addEventListener('click', () => this.handleDeleteChannel());
            }

            // 数据记录表单提交
            const dataRecordForm = document.getElementById('dataRecordForm');
            if (dataRecordForm) {
                dataRecordForm.addEventListener('submit', (e) => this.handleDataRecord(e));
            }

            // 删除数据记录
            const deleteDataRecordBtn = document.getElementById('deleteDataRecord');
            if (deleteDataRecordBtn) {
                deleteDataRecordBtn.addEventListener('click', () => this.handleDeleteDataRecord());
            }

            // 添加数据记录
            const addDataRecordBtn = document.getElementById('addDataRecord');
            if (addDataRecordBtn) {
                addDataRecordBtn.addEventListener('click', () => this.showAddDataRecordModal());
            }

            // 筛选功能
            const channelFilter = document.getElementById('channelFilter');
            if (channelFilter) {
                channelFilter.addEventListener('change', () => this.applyFilters());
            }

            const statusFilter = document.getElementById('statusFilter');
            if (statusFilter) {
                statusFilter.addEventListener('change', () => this.applyFilters());
            }

            // 模态框关闭
            document.querySelectorAll('.close').forEach(closeBtn => {
                closeBtn.addEventListener('click', (e) => this.closeModal(e.target.closest('.modal')));
            });

            // 点击模态框外部关闭
            document.querySelectorAll('.modal').forEach(modal => {
                modal.addEventListener('click', (e) => {
                    if (e.target === modal) {
                        this.closeModal(modal);
                    }
                });
            });

            // 轮播开关事件
            const autoScrollToggle = document.getElementById('autoScrollToggle');
            if (autoScrollToggle) {
                autoScrollToggle.addEventListener('click', () => this.toggleAutoScroll());
            }

            // 数据管理事件
            this.bindDataManagementEvents();
            
            // 保存数据按钮事件
            const saveDataBtn = document.getElementById('saveData');
            if (saveDataBtn) {
                saveDataBtn.addEventListener('click', () => this.saveCurrentData());
            }

            // 保存当前数据按钮事件（主页数据管理面板）
            const saveCurrentDataBtn = document.getElementById('saveCurrentData');
            if (saveCurrentDataBtn) {
                saveCurrentDataBtn.addEventListener('click', () => this.saveCurrentData());
            }
        } catch (error) {
            console.error('绑定事件时出错:', error);
        }
    }

    // 渲染堆叠轮播
    renderCarousel() {
        try {
            const carousel = document.getElementById('furnaceCarousel');
            if (!carousel) {
                console.error('找不到轮播容器 furnaceCarousel');
                return;
            }

            console.log('开始渲染堆叠轮播，高炉数量:', this.furnaces.length);
            
            // 只清空轮播内容，保留控制面板
            const existingControls = carousel.querySelector('.carousel-controls');
            carousel.innerHTML = '';
            
            // 重新添加控制面板
            if (existingControls) {
                carousel.appendChild(existingControls);
            }

            // 创建轮播容器
            const carouselContainer = document.createElement('div');
            carouselContainer.className = 'carousel-container';

            // 创建所有高炉幻灯片
            this.furnaces.forEach((furnace, index) => {
                const slide = document.createElement('div');
                slide.className = 'carousel-slide';
                
                const furnaceElement = this.createFurnaceElement(furnace);
                furnaceElement.style.cursor = 'pointer';
                
                // 添加鼠标悬停事件 - 停止自动轮播
                furnaceElement.addEventListener('mouseenter', () => this.stopAutoScroll());
                furnaceElement.addEventListener('mouseleave', () => this.restartAutoScroll());
                
                slide.appendChild(furnaceElement);
                carouselContainer.appendChild(slide);
            });

            carousel.appendChild(carouselContainer);

            // 添加导航按钮
            if (this.furnaces.length > 1) {
                this.renderCarouselNav(carousel);
                this.renderCarouselIndicators(carousel);
            }

            // 设置初始状态
            this.updateCarousel();

            console.log('堆叠轮播渲染完成');
        } catch (error) {
            console.error('渲染堆叠轮播时出错:', error);
            this.showErrorMessage('渲染堆叠轮播失败: ' + error.message);
        }
    }

    // 渲染轮播导航
    renderCarouselNav(carousel) {
        const prevBtn = document.createElement('button');
        prevBtn.className = 'carousel-nav carousel-prev';
        prevBtn.innerHTML = '‹';
        prevBtn.addEventListener('click', () => this.prevSlide());

        const nextBtn = document.createElement('button');
        nextBtn.className = 'carousel-nav carousel-next';
        nextBtn.innerHTML = '›';
        nextBtn.addEventListener('click', () => this.nextSlide());

        carousel.appendChild(prevBtn);
        carousel.appendChild(nextBtn);
    }

    // 渲染轮播指示器
    renderCarouselIndicators(carousel) {
        const indicators = document.createElement('div');
        indicators.className = 'carousel-indicators';

        this.furnaces.forEach((_, index) => {
            const indicator = document.createElement('div');
            indicator.className = `carousel-indicator ${index === this.currentSlide ? 'active' : ''}`;
            indicator.addEventListener('click', () => this.goToSlide(index));
            indicators.appendChild(indicator);
        });

        carousel.appendChild(indicators);
    }

    // 上一张幻灯片
    prevSlide() {
        this.currentSlide = this.currentSlide > 0 ? this.currentSlide - 1 : this.furnaces.length - 1;
        this.updateCarousel();
    }

    // 下一张幻灯片
    nextSlide() {
        this.currentSlide = this.currentSlide < this.furnaces.length - 1 ? this.currentSlide + 1 : 0;
        this.updateCarousel();
    }

    // 跳转到指定幻灯片
    goToSlide(index) {
        this.currentSlide = index;
        this.updateCarousel();
    }

    // 更新轮播显示
    updateCarousel() {
        const slides = document.querySelectorAll('.carousel-slide');
        const indicators = document.querySelectorAll('.carousel-indicator');
        
        slides.forEach((slide, index) => {
            slide.classList.remove('active', 'prev', 'next');
            
            if (index === this.currentSlide) {
                slide.classList.add('active');
            } else if (index === (this.currentSlide - 1 + this.furnaces.length) % this.furnaces.length) {
                slide.classList.add('prev');
            } else if (index === (this.currentSlide + 1) % this.furnaces.length) {
                slide.classList.add('next');
            }
        });
        
        indicators.forEach((indicator, index) => {
            indicator.classList.toggle('active', index === this.currentSlide);
        });
    }

    // 创建高炉元素
    createFurnaceElement(furnace) {
        const furnaceDiv = document.createElement('div');
        furnaceDiv.className = 'furnace';
        furnaceDiv.dataset.furnaceId = furnace.id;

        // 高炉头部
        const headerDiv = document.createElement('div');
        headerDiv.className = 'furnace-header';
        
        const nameDiv = document.createElement('div');
        nameDiv.className = 'furnace-name';
        nameDiv.textContent = furnace.name;
        
        headerDiv.appendChild(nameDiv);
        furnaceDiv.appendChild(headerDiv);

        // 高炉主体 - 使用图片
        const bodyDiv = document.createElement('div');
        bodyDiv.className = 'furnace-body';
        
        const furnaceImage = document.createElement('img');
        furnaceImage.className = 'furnace-image';
        
        // 根据高炉ID设置对应的图片
        const imageFiles = {
            1: '001.png',
            2: '002.png', 
            3: '003.jpg',
            4: '004.jpg',
            5: '005.jpg',
            6: '006.jpg'
        };
        furnaceImage.src = imageFiles[furnace.id] || '20251011071307_20_6.jpg';
        furnaceImage.alt = furnace.name;
        furnaceImage.style.opacity = '0.5'; // 设置50%透明度
        furnaceImage.onerror = () => {
            console.warn('图片加载失败:', furnaceImage.src);
            // 如果图片加载失败，显示备用内容
            bodyDiv.innerHTML = `<div style="display: flex; align-items: center; justify-content: center; height: 100%; color: #666; font-size: 18px;">${furnace.name}</div>`;
        };
        
        bodyDiv.appendChild(furnaceImage);

        // 添加铁水沟卡片 - 根据高炉ID确定位置数量
        const positions = dataManager.getAllPositions(furnace.id);
        positions.forEach(position => {
            const channelCard = this.createChannelCard(furnace.id, position);
            bodyDiv.appendChild(channelCard);
        });

        furnaceDiv.appendChild(bodyDiv);

        // 为高炉主体添加点击事件（不包括信息卡区域）
        bodyDiv.addEventListener('click', (e) => {
            // 如果点击的是信息卡区域，不处理
            if (e.target.closest('.channel-card')) {
                return;
            }
            // 点击高炉主体区域，进入数据管理页面
            this.showFurnaceDataManagementWithAllChannels(furnace);
        });

        return furnaceDiv;
    }

    // 创建铁水沟卡片
    createChannelCard(furnaceId, position) {
        try {
            const cardDiv = document.createElement('div');
            cardDiv.className = `channel-card ${position}`;
            
            // 根据位置确定铁水沟号（左上角开始顺时针命名）
            const channelNumber = this.getChannelNumberByPosition(position, furnaceId);
            
            // 获取该铁水沟的最新数据记录
            const latestRecord = dataManager.getLatestChannelDataRecord(furnaceId, channelNumber);
            
            if (latestRecord) {
                // 有最新数据记录的卡片
                const isOnline = latestRecord.status === 'online';
                
                // 根据高炉ID确定铁水沟显示名称
                const channelDisplayName = (furnaceId === 5 || furnaceId === 6) ? 
                    `${latestRecord.channelNumber}铁水沟` : `${latestRecord.channelNumber}号铁水沟`;
                
                cardDiv.innerHTML = `
                    <div class="channel-info">
                        <div>
                            <span class="channel-label">铁水沟号:</span>
                            <span class="channel-value">${channelDisplayName}</span>
                        </div>
                        <div>
                            <span class="channel-label">上线日期:</span>
                            <span class="channel-value">${dataManager.formatDate(latestRecord.onlineTime)}</span>
                        </div>
                        <div>
                            <span class="channel-label">通铁量:</span>
                            <span class="channel-value">${latestRecord.ironThroughput ? (latestRecord.ironThroughput / 10000).toFixed(2) + '万吨' : '未设置'}</span>
                        </div>
                        <div>
                            <span class="channel-label">下线日期:</span>
                            <span class="channel-value">${latestRecord.offlineTime ? dataManager.formatDate(latestRecord.offlineTime) : '未下线'}</span>
                        </div>
                        <div>
                            <span class="channel-label">事由:</span>
                            <span class="channel-value">${this.escapeHtml(latestRecord.reason || '无')}</span>
                        </div>
                        <div class="channel-status-toggle">
                            <span class="status-label">状态:</span>
                            <div class="status-toggle-switch ${isOnline ? 'active' : ''}" data-furnace-id="${furnaceId}" data-channel-number="${channelNumber}">
                                <div class="toggle-handle"></div>
                            </div>
                            <span class="status-text">${isOnline ? '上线' : '下线'}</span>
                        </div>
                    </div>
                `;
                
                // 根据状态设置卡片样式
                if (isOnline) {
                    cardDiv.classList.add('online');
                } else {
                    cardDiv.classList.add('offline');
                }
                
                // 添加状态开关点击事件
                const toggleSwitch = cardDiv.querySelector('.status-toggle-switch');
                if (toggleSwitch) {
                    toggleSwitch.addEventListener('click', (e) => {
                        e.stopPropagation();
                        this.toggleChannelStatus(furnaceId, channelNumber, toggleSwitch);
                    });
                }
                
                // 所有高炉：双击卡片进入数据管理页面并设置铁水沟筛选
                cardDiv.style.cursor = 'pointer';
                let clickTimer = null;
                cardDiv.addEventListener('click', (e) => {
                    if (e.target.closest('.status-toggle-switch')) {
                        return; // 如果点击的是状态开关，不处理双击
                    }
                    
                    if (clickTimer === null) {
                        // 第一次点击，设置定时器
                        clickTimer = setTimeout(() => {
                            clickTimer = null;
                        }, 300); // 300ms内没有第二次点击，清除定时器
                    } else {
                        // 第二次点击，执行双击操作
                        clearTimeout(clickTimer);
                        clickTimer = null;
                        this.showFurnaceDataManagementWithChannel(furnaceId, channelNumber);
                    }
                });
            } else {
                // 无数据记录的卡片
                cardDiv.className += ' empty-channel';
                // 根据高炉ID确定铁水沟显示名称
                const channelDisplayName = (furnaceId === 5 || furnaceId === 6) ? 
                    `${channelNumber}铁水沟` : `${channelNumber}号铁水沟`;
                
                cardDiv.innerHTML = `
                    <div>${channelDisplayName}<br>暂无数据</div>
                `;
                
                // 所有高炉：双击卡片进入数据管理页面并设置铁水沟筛选
                cardDiv.style.cursor = 'pointer';
                let clickTimer = null;
                cardDiv.addEventListener('click', (e) => {
                    if (clickTimer === null) {
                        // 第一次点击，设置定时器
                        clickTimer = setTimeout(() => {
                            clickTimer = null;
                        }, 300); // 300ms内没有第二次点击，清除定时器
                    } else {
                        // 第二次点击，执行双击操作
                        clearTimeout(clickTimer);
                        clickTimer = null;
                        this.showFurnaceDataManagementWithChannel(furnaceId, channelNumber);
                    }
                });
            }
            
            return cardDiv;
        } catch (error) {
            console.error('创建铁水沟卡片时出错:', error);
            const errorCard = document.createElement('div');
            errorCard.className = `channel-card ${position} empty-channel`;
            errorCard.innerHTML = '<div>错误</div>';
            return errorCard;
        }
    }

    // 根据位置获取铁水沟号（左上角开始顺时针命名）
    getChannelNumberByPosition(position, furnaceId) {
        // 5号和11号高炉只有3个铁水沟，左上为东场，右上为南场，右下为西场
        if (furnaceId === 5 || furnaceId === 6) { // 6号高炉现在是11号高炉
            const positionMapping = {
                'top-left': '东场',
                'top-right': '南场', 
                'bottom-right': '西场'
            };
            return positionMapping[position] || '东场';
        }
        
        // 其他高炉（1-4号）有4个铁水沟
        const positionMapping = {
            'top-left': '1',
            'top-right': '2', 
            'bottom-right': '3',
            'bottom-left': '4'
        };
        return positionMapping[position] || '1';
    }

    // 动态更新铁水沟筛选选项
    updateChannelFilterOptions(furnaceId) {
        const channelFilter = document.getElementById('channelFilter');
        if (!channelFilter) return;
        
        // 清空现有选项
        channelFilter.innerHTML = '<option value="all">全部铁水沟</option>';
        
        // 根据高炉ID添加相应的铁水沟选项
        if (furnaceId === 5 || furnaceId === 6) {
            // 5号和11号高炉：东场、南场、西场
            const channelOptions = [
                { value: '东场', text: '东场铁水沟' },
                { value: '南场', text: '南场铁水沟' },
                { value: '西场', text: '西场铁水沟' }
            ];
            
            channelOptions.forEach(option => {
                const optionElement = document.createElement('option');
                optionElement.value = option.value;
                optionElement.textContent = option.text;
                channelFilter.appendChild(optionElement);
            });
        } else {
            // 其他高炉：1-4号铁水沟
            for (let i = 1; i <= 4; i++) {
                const optionElement = document.createElement('option');
                optionElement.value = i.toString();
                optionElement.textContent = `${i}号铁水沟`;
                channelFilter.appendChild(optionElement);
            }
        }
    }

    // 显示高炉数据管理页面
    showFurnaceDataManagement(furnace) {
        try {
            this.currentFurnaceId = furnace.id;
            const modal = document.getElementById('furnaceDataModal');
            const title = document.getElementById('furnaceDataTitle');
            const tableBody = document.getElementById('furnaceDataTableBody');
            const channelFilter = document.getElementById('channelFilter');
            
            if (modal && title && tableBody && channelFilter) {
                title.textContent = `${furnace.name} - 数据管理`;
                
                // 动态更新铁水沟筛选选项
                this.updateChannelFilterOptions(furnace.id);
                
                this.renderDataTable(furnace.id, tableBody);
                
                // 强制停止自动轮播
                console.log('打开数据管理页面，强制停止自动轮播');
                this.stopAutoScroll();
                
                // 显示模态框
                modal.style.display = 'block';
                
                // 添加额外的检查，确保自动轮播已停止
                setTimeout(() => {
                    if (this.autoScrollInterval) {
                        console.warn('自动轮播仍在运行，强制停止');
                        this.stopAutoScroll();
                    }
                }, 100);
            }
        } catch (error) {
            console.error('显示高炉数据管理页面时出错:', error);
        }
    }

    // 渲染数据表格
    renderDataTable(furnaceId, tableBody, channelFilter = 'all', statusFilter = 'all') {
        try {
            const records = dataManager.getFurnaceDataRecords(furnaceId);
            tableBody.innerHTML = '';

            // 筛选记录
            this.filteredRecords = records.filter(record => {
                const channelMatch = channelFilter === 'all' || record.channelNumber === channelFilter;
                const statusMatch = statusFilter === 'all' || record.status === statusFilter;
                return channelMatch && statusMatch;
            });

            if (this.filteredRecords.length === 0) {
                tableBody.innerHTML = `
                    <tr>
                        <td colspan="16" style="text-align: center; color: #7f8c8d; padding: 40px;">
                            暂无数据记录，点击"添加记录"按钮创建第一条记录
                        </td>
                    </tr>
                `;
                this.hidePagination();
                return;
            }

            // 计算分页
            this.totalPages = Math.ceil(this.filteredRecords.length / this.pageSize);
            this.currentPage = Math.min(this.currentPage, this.totalPages);
            
            // 获取当前页的数据
            const startIndex = (this.currentPage - 1) * this.pageSize;
            const endIndex = Math.min(startIndex + this.pageSize, this.filteredRecords.length);
            const currentPageRecords = this.filteredRecords.slice(startIndex, endIndex);

            // 渲染当前页数据
            currentPageRecords.forEach(record => {
                const row = document.createElement('tr');
                const statusText = record.status === 'online' ? '上线' : '下线';
                const statusClass = record.status === 'online' ? 'status-online' : 'status-offline';
                
                // 根据高炉ID确定铁水沟显示名称
                const channelDisplayName = (furnaceId === 5 || furnaceId === 6) ? 
                    `${record.channelNumber}铁水沟` : `${record.channelNumber}号铁水沟`;
                
                row.innerHTML = `
                    <td>${channelDisplayName}</td>
                    <td>${dataManager.formatDateTime(record.onlineTime)}</td>
                    <td>${record.ironThroughput ? (record.ironThroughput / 10000).toFixed(2) + '万吨' : '未设置'}</td>
                    <td>${dataManager.formatDateTime(record.offlineTime)}</td>
                    <td class="${statusClass}">${statusText}</td>
                    <td>${this.escapeHtml(record.reason || '')}</td>
                    <td>${this.escapeHtml(record.ironLine || '')}</td>
                    <td>${this.escapeHtml(record.ironReturn || '')}</td>
                    <td>${this.escapeHtml(record.slagLine || '')}</td>
                    <td>${this.escapeHtml(record.slagReturn || '')}</td>
                    <td>${this.escapeHtml(record.slagChannel || '')}</td>
                    <td>${this.escapeHtml(record.ramming || '')}</td>
                    <td>${this.escapeHtml(record.spraying || '')}</td>
                    <td>${this.escapeHtml(record.ironHook || '')}</td>
                    <td>${this.escapeHtml(record.bigGateBlock || '')}</td>
                    <td>
                        <div class="action-buttons">
                            <button class="table-btn edit" onclick="app.editDataRecord(${furnaceId}, ${record.id})">编辑</button>
                            <button class="table-btn delete" onclick="app.deleteDataRecord(${furnaceId}, ${record.id})">删除</button>
                        </div>
                    </td>
                `;
                tableBody.appendChild(row);
            });

            // 显示分页控件
            this.showPagination();
            
        } catch (error) {
            console.error('渲染数据表格时出错:', error);
        }
    }

    // 显示添加数据记录模态框
    showAddDataRecordModal() {
        try {
            this.currentEditingDataRecord = null;
            const modal = document.getElementById('dataRecordModal');
            const title = document.getElementById('dataRecordTitle');
            const form = document.getElementById('dataRecordForm');
            
            if (modal && title && form) {
                title.textContent = '添加数据记录';
                form.reset();
                document.getElementById('dataRecordId').value = '';
                modal.style.display = 'block';
            }
        } catch (error) {
            console.error('显示添加数据记录模态框时出错:', error);
        }
    }

    // 编辑数据记录
    editDataRecord(furnaceId, recordId) {
        try {
            const record = dataManager.getFurnaceDataRecord(furnaceId, recordId);
            if (record) {
                this.currentEditingDataRecord = { furnaceId, recordId };
                const modal = document.getElementById('dataRecordModal');
                const title = document.getElementById('dataRecordTitle');
                const form = document.getElementById('dataRecordForm');
                
                if (modal && title && form) {
                    title.textContent = '编辑数据记录';
                    document.getElementById('dataRecordId').value = recordId;
                    document.getElementById('onlineTime').value = record.onlineTime ? record.onlineTime.slice(0, 10) : '';
                    document.getElementById('ironThroughput').value = record.ironThroughput;
                    document.getElementById('offlineTime').value = record.offlineTime ? record.offlineTime.slice(0, 10) : '';
                    document.getElementById('reason').value = record.reason || '';
                    document.getElementById('ironLine').value = record.ironLine || '';
                    document.getElementById('ironReturn').value = record.ironReturn || '';
                    document.getElementById('slagLine').value = record.slagLine || '';
                    document.getElementById('slagReturn').value = record.slagReturn || '';
                    document.getElementById('slagChannel').value = record.slagChannel || '';
                    document.getElementById('ramming').value = record.ramming || '';
                    document.getElementById('spraying').value = record.spraying || '';
                    document.getElementById('ironHook').value = record.ironHook || '';
                    document.getElementById('bigGateBlock').value = record.bigGateBlock || '';
                    
                    modal.style.display = 'block';
                }
            }
        } catch (error) {
            console.error('编辑数据记录时出错:', error);
        }
    }

    // 处理数据记录表单提交
    handleDataRecord(e) {
        e.preventDefault();
        try {
            const recordId = document.getElementById('dataRecordId').value;
            const onlineTime = document.getElementById('onlineTime').value;
            const ironThroughput = document.getElementById('ironThroughput').value;
            const offlineTime = document.getElementById('offlineTime').value;
            const reason = document.getElementById('reason').value;
            const ironLine = document.getElementById('ironLine').value;
            const ironReturn = document.getElementById('ironReturn').value;
            const slagLine = document.getElementById('slagLine').value;
            const slagReturn = document.getElementById('slagReturn').value;
            const slagChannel = document.getElementById('slagChannel').value;
            const ramming = document.getElementById('ramming').value;
            const spraying = document.getElementById('spraying').value;
            const ironHook = document.getElementById('ironHook').value;
            const bigGateBlock = document.getElementById('bigGateBlock').value;

            // 所有字段都可以为空，直接保存数据
            const recordData = {
                onlineTime: onlineTime,
                ironThroughput: ironThroughput,
                offlineTime: offlineTime,
                reason: reason,
                ironLine: ironLine,
                ironReturn: ironReturn,
                slagLine: slagLine,
                slagReturn: slagReturn,
                slagChannel: slagChannel,
                ramming: ramming,
                spraying: spraying,
                ironHook: ironHook,
                bigGateBlock: bigGateBlock
            };

            // 确保有铁水沟号
            if (!window.currentSelectedChannel) {
                alert('请先点击铁水沟信息卡选择要添加记录的铁水沟');
                return;
            }

            if (this.currentEditingDataRecord) {
                // 更新记录
                dataManager.updateFurnaceDataRecord(
                    this.currentEditingDataRecord.furnaceId,
                    recordId,
                    recordData
                );
            } else {
                // 添加新记录，确保使用正确的铁水沟号
                recordData.channelNumber = window.currentSelectedChannel;
                dataManager.addFurnaceDataRecord(this.currentFurnaceId, recordData);
            }

            this.closeModal(document.getElementById('dataRecordModal'));
            this.renderDataTable(this.currentFurnaceId, document.getElementById('furnaceDataTableBody'));
            // 更新高炉信息卡显示最新数据
            this.renderCarousel();
            this.currentEditingDataRecord = null;
        } catch (error) {
            console.error('处理数据记录时出错:', error);
        }
    }

    // 删除数据记录
    deleteDataRecord(furnaceId, recordId) {
        try {
            if (confirm('确定要删除这条数据记录吗？')) {
                dataManager.deleteFurnaceDataRecord(furnaceId, recordId);
                this.renderDataTable(furnaceId, document.getElementById('furnaceDataTableBody'));
            }
        } catch (error) {
            console.error('删除数据记录时出错:', error);
        }
    }

    // 处理删除数据记录
    handleDeleteDataRecord() {
        try {
            if (this.currentEditingDataRecord && confirm('确定要删除这条数据记录吗？')) {
                dataManager.deleteFurnaceDataRecord(
                    this.currentEditingDataRecord.furnaceId,
                    document.getElementById('dataRecordId').value
                );
                
                this.closeModal(document.getElementById('dataRecordModal'));
                this.renderDataTable(this.currentFurnaceId, document.getElementById('furnaceDataTableBody'));
                this.currentEditingDataRecord = null;
            }
        } catch (error) {
            console.error('处理删除数据记录时出错:', error);
        }
    }

    // 显示编辑铁水沟模态框
    showEditChannelModal(furnaceId, channelId) {
        try {
            const furnace = dataManager.getFurnaceById(furnaceId);
            if (!furnace) {
                console.error('找不到高炉:', furnaceId);
                return;
            }
            
            let channel = null;
            // 找到对应的铁水沟
            for (const [position, ch] of Object.entries(furnace.channels)) {
                if (ch.id === parseInt(channelId)) {
                    channel = ch;
                    break;
                }
            }
            
            if (channel) {
                this.currentEditingChannel = { furnaceId, channelId };
                const modal = document.getElementById('editChannelModal');
                if (modal) {
                    modal.style.display = 'block';
                    document.getElementById('editChannelId').value = channelId;
                    document.getElementById('editChannelNumber').value = channel.channelNumber;
                    document.getElementById('editIronOutput').value = channel.ironOutput;
                    document.getElementById('editBuildDate').value = channel.buildDate;
                    document.getElementById('editMaintenanceDate').value = channel.maintenanceDate;
                    document.getElementById('editStatus').value = channel.status;
                }
            }
        } catch (error) {
            console.error('显示编辑模态框时出错:', error);
        }
    }

    // 关闭模态框
    closeModal(modal) {
        if (modal) {
            modal.style.display = 'none';
            
            // 如果是关闭数据管理模态框，重新开始轮播
            if (modal.id === 'furnaceDataModal') {
                this.restartAutoScroll();
            }
        }
    }

    // 处理编辑铁水沟
    handleEditChannel(e) {
        e.preventDefault();
        try {
            const channelId = document.getElementById('editChannelId').value;
            const channelNumber = document.getElementById('editChannelNumber').value;
            const ironOutput = document.getElementById('editIronOutput').value;
            const buildDate = document.getElementById('editBuildDate').value;
            const maintenanceDate = document.getElementById('editMaintenanceDate').value;
            const status = document.getElementById('editStatus').value;
            
            if (this.currentEditingChannel && channelNumber && ironOutput && buildDate && maintenanceDate && status) {
                const channelData = {
                    channelNumber: channelNumber,
                    ironOutput: ironOutput,
                    buildDate: buildDate,
                    maintenanceDate: maintenanceDate,
                    status: status
                };
                
                dataManager.updateChannel(
                    this.currentEditingChannel.furnaceId,
                    channelId,
                    channelData
                );
                
                this.closeModal(document.getElementById('editChannelModal'));
                this.renderCarousel();
                this.currentEditingChannel = null;
            }
        } catch (error) {
            console.error('处理编辑铁水沟时出错:', error);
        }
    }

    // 处理删除铁水沟
    handleDeleteChannel() {
        try {
            if (this.currentEditingChannel && confirm('确定要删除这条铁水沟信息吗？')) {
                dataManager.deleteChannel(
                    this.currentEditingChannel.furnaceId,
                    document.getElementById('editChannelId').value
                );
                
                this.closeModal(document.getElementById('editChannelModal'));
                this.renderCarousel();
                this.currentEditingChannel = null;
            }
        } catch (error) {
            console.error('处理删除铁水沟时出错:', error);
        }
    }

    // 应用筛选
    applyFilters() {
        try {
            const channelFilter = document.getElementById('channelFilter').value;
            const statusFilter = document.getElementById('statusFilter').value;
            const tableBody = document.getElementById('furnaceDataTableBody');
            
            if (tableBody && this.currentFurnaceId) {
                // 重置到第一页
                this.currentPage = 1;
                this.renderDataTable(this.currentFurnaceId, tableBody, channelFilter, statusFilter);
            }
        } catch (error) {
            console.error('应用筛选时出错:', error);
        }
    }

    // 开始自动滚动
    startAutoScroll() {
        if (this.furnaces.length <= 1) return;
        
        // 清除现有的定时器
        if (this.autoScrollInterval) {
            clearInterval(this.autoScrollInterval);
        }
        
        // 每3秒自动滚动一次
        this.autoScrollInterval = setInterval(() => {
            this.nextSlide();
        }, 3000);
    }

    // 停止自动滚动
    stopAutoScroll() {
        if (this.autoScrollInterval) {
            console.log('停止自动轮播，清除定时器');
            clearInterval(this.autoScrollInterval);
            this.autoScrollInterval = null;
        } else {
            console.log('自动轮播已经停止，无需操作');
        }
    }

    // 重新开始自动滚动
    restartAutoScroll() {
        const toggleSwitch = document.getElementById('toggleSwitch');
        if (toggleSwitch && toggleSwitch.classList.contains('active')) {
            this.stopAutoScroll();
            this.startAutoScroll();
        }
    }

    // 切换自动轮播
    toggleAutoScroll() {
        const toggleSwitch = document.getElementById('toggleSwitch');
        if (this.autoScrollInterval) {
            // 如果正在自动轮播，停止它
            this.stopAutoScroll();
            toggleSwitch.classList.remove('active');
            console.log('自动轮播已关闭');
        } else {
            // 如果停止状态，开始自动轮播
            this.startAutoScroll();
            toggleSwitch.classList.add('active');
            console.log('自动轮播已开启');
        }
    }

    // 切换铁水沟状态
    toggleChannelStatus(furnaceId, channelNumber, toggleSwitch) {
        try {
            // 获取该铁水沟的最新数据记录
            const latestRecord = dataManager.getLatestChannelDataRecord(furnaceId, channelNumber);
            if (!latestRecord) return;

            const currentStatus = latestRecord.status;
            const newStatus = currentStatus === 'online' ? 'offline' : 'online';
            
            // 更新数据记录状态
            dataManager.updateFurnaceDataRecordStatus(furnaceId, latestRecord.id, newStatus);
            
            // 更新开关状态
            toggleSwitch.classList.toggle('active', newStatus === 'online');
            
            // 更新状态文本
            const statusText = toggleSwitch.parentElement.querySelector('.status-text');
            if (statusText) {
                statusText.textContent = newStatus === 'online' ? '上线' : '下线';
            }
            
            // 更新卡片样式
            const card = toggleSwitch.closest('.channel-card');
            if (card) {
                card.classList.toggle('online', newStatus === 'online');
                card.classList.toggle('offline', newStatus === 'offline');
            }
            
            console.log(`铁水沟 ${channelNumber} 状态已切换为: ${newStatus}`);
        } catch (error) {
            console.error('切换铁水沟状态时出错:', error);
        }
    }

    // 显示高炉数据管理页面并设置铁水沟筛选
    showFurnaceDataManagementWithChannel(furnaceId, channelNumber) {
        try {
            const furnace = dataManager.getFurnaceById(furnaceId);
            if (!furnace) return;

            this.currentFurnaceId = furnaceId;
            const modal = document.getElementById('furnaceDataModal');
            const title = document.getElementById('furnaceDataTitle');
            const tableBody = document.getElementById('furnaceDataTableBody');
            const channelFilter = document.getElementById('channelFilter');
            
            if (modal && title && tableBody && channelFilter) {
                title.textContent = `${furnace.name} - 数据管理`;
                
                // 动态更新铁水沟筛选选项
                this.updateChannelFilterOptions(furnaceId);
                
                // 设置铁水沟筛选为点击的铁水沟
                channelFilter.value = channelNumber;
                
                // 设置全局变量，记录当前选择的铁水沟号
                window.currentSelectedChannel = channelNumber;
                
                // 渲染数据表格，应用铁水沟筛选
                this.renderDataTable(furnaceId, tableBody, channelNumber, 'all');
                
                // 强制停止自动轮播
                console.log('打开数据管理页面，强制停止自动轮播');
                this.stopAutoScroll();
                
                // 显示模态框
                modal.style.display = 'block';
                
                // 添加额外的检查，确保自动轮播已停止
                setTimeout(() => {
                    if (this.autoScrollInterval) {
                        console.warn('自动轮播仍在运行，强制停止');
                        this.stopAutoScroll();
                    }
                }, 100);
            }
        } catch (error) {
            console.error('显示高炉数据管理页面时出错:', error);
        }
    }

    // 显示高炉数据管理页面并显示所有铁水沟记录
    showFurnaceDataManagementWithAllChannels(furnace) {
        try {
            this.currentFurnaceId = furnace.id;
            const modal = document.getElementById('furnaceDataModal');
            const title = document.getElementById('furnaceDataTitle');
            const tableBody = document.getElementById('furnaceDataTableBody');
            const channelFilter = document.getElementById('channelFilter');
            
            if (modal && title && tableBody && channelFilter) {
                title.textContent = `${furnace.name} - 数据管理`;
                
                // 动态更新铁水沟筛选选项
                this.updateChannelFilterOptions(furnace.id);
                
                // 设置铁水沟筛选为"全部"
                channelFilter.value = 'all';
                
                // 清除全局变量，表示没有特定铁水沟被选择
                window.currentSelectedChannel = null;
                
                // 渲染数据表格，显示所有铁水沟记录
                this.renderDataTable(furnace.id, tableBody, 'all', 'all');
                
                // 强制停止自动轮播
                console.log('打开数据管理页面，强制停止自动轮播');
                this.stopAutoScroll();
                
                // 显示模态框
                modal.style.display = 'block';
                
                // 添加额外的检查，确保自动轮播已停止
                setTimeout(() => {
                    if (this.autoScrollInterval) {
                        console.warn('自动轮播仍在运行，强制停止');
                        this.stopAutoScroll();
                    }
                }, 100);
            }
        } catch (error) {
            console.error('显示高炉数据管理页面时出错:', error);
        }
    }

    // 辅助方法
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    getPositionDisplayName(position) {
        const positionNames = {
            'top-left': '左上',
            'top-right': '右上', 
            'bottom-left': '左下',
            'bottom-right': '右下',
            'bottom-center': '底部中间'
        };
        return positionNames[position] || position;
    }

    // 显示分页控件
    showPagination() {
        const paginationControls = document.getElementById('paginationControls');
        if (paginationControls) {
            paginationControls.style.display = 'block';
            this.updatePaginationInfo();
            this.bindPaginationEvents();
        }
    }

    // 隐藏分页控件
    hidePagination() {
        const paginationControls = document.getElementById('paginationControls');
        if (paginationControls) {
            paginationControls.style.display = 'none';
        }
    }

    // 更新分页信息
    updatePaginationInfo() {
        const paginationInfo = document.getElementById('paginationInfo');
        if (paginationInfo) {
            const startIndex = (this.currentPage - 1) * this.pageSize + 1;
            const endIndex = Math.min(this.currentPage * this.pageSize, this.filteredRecords.length);
            paginationInfo.textContent = `第 ${this.currentPage} 页，共 ${this.totalPages} 页 (显示 ${startIndex}-${endIndex} 条，共 ${this.filteredRecords.length} 条记录)`;
        }

        // 更新页码按钮
        this.updatePageNumbers();
    }

    // 更新页码按钮
    updatePageNumbers() {
        const pageNumbers = document.getElementById('pageNumbers');
        if (!pageNumbers) return;

        pageNumbers.innerHTML = '';

        // 显示最多7个页码按钮
        let startPage = Math.max(1, this.currentPage - 3);
        let endPage = Math.min(this.totalPages, this.currentPage + 3);

        // 如果总页数超过7页，调整显示范围
        if (endPage - startPage < 6) {
            if (startPage === 1) {
                endPage = Math.min(this.totalPages, startPage + 6);
            } else if (endPage === this.totalPages) {
                startPage = Math.max(1, endPage - 6);
            }
        }

        for (let i = startPage; i <= endPage; i++) {
            const pageBtn = document.createElement('button');
            pageBtn.className = `pagination-btn ${i === this.currentPage ? 'active' : ''}`;
            pageBtn.textContent = i;
            pageBtn.addEventListener('click', () => this.goToPage(i));
            pageNumbers.appendChild(pageBtn);
        }
    }

    // 绑定分页事件
    bindPaginationEvents() {
        const firstPage = document.getElementById('firstPage');
        const prevPage = document.getElementById('prevPage');
        const nextPage = document.getElementById('nextPage');
        const lastPage = document.getElementById('lastPage');

        if (firstPage) {
            firstPage.onclick = () => this.goToPage(1);
            firstPage.disabled = this.currentPage === 1;
        }

        if (prevPage) {
            prevPage.onclick = () => this.goToPage(this.currentPage - 1);
            prevPage.disabled = this.currentPage === 1;
        }

        if (nextPage) {
            nextPage.onclick = () => this.goToPage(this.currentPage + 1);
            nextPage.disabled = this.currentPage === this.totalPages;
        }

        if (lastPage) {
            lastPage.onclick = () => this.goToPage(this.totalPages);
            lastPage.disabled = this.currentPage === this.totalPages;
        }
    }

    // 跳转到指定页面
    goToPage(page) {
        if (page >= 1 && page <= this.totalPages && page !== this.currentPage) {
            this.currentPage = page;
            this.renderDataTable(this.currentFurnaceId, document.getElementById('furnaceDataTableBody'));
        }
    }

    showErrorMessage(message) {
        const carousel = document.getElementById('furnaceCarousel');
        if (carousel) {
            carousel.innerHTML = `<div style="background: #f8d7da; color: #721c24; padding: 20px; border-radius: 5px; text-align: center;">${message}</div>`;
        }
    }

    // 绑定数据管理事件
    bindDataManagementEvents() {
        try {
            // 导出数据
            const exportBtn = document.getElementById('exportData');
            if (exportBtn) {
                exportBtn.addEventListener('click', () => this.exportData());
            }

            // 导入数据
            const importInput = document.getElementById('importFile');
            if (importInput) {
                importInput.addEventListener('change', (e) => {
                    const file = e.target.files[0];
                    if (file) {
                        this.importData(file);
                    }
                    // 重置文件输入
                    e.target.value = '';
                });
            }

            // 重置数据
            const resetBtn = document.getElementById('resetData');
            if (resetBtn) {
                resetBtn.addEventListener('click', () => this.resetData());
            }

            // 更新数据统计信息
            this.updateDataStats();
        } catch (error) {
            console.error('绑定数据管理事件时出错:', error);
        }
    }

    // 导出数据
    exportData() {
        try {
            const data = dataManager.getData();
            if (!data) {
                alert('没有数据可导出');
                return;
            }

            const dataStr = JSON.stringify(data, null, 2);
            const dataBlob = new Blob([dataStr], { type: 'application/json' });
            
            const url = URL.createObjectURL(dataBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `高炉铁水沟数据备份_${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            alert('数据导出成功！');
        } catch (error) {
            console.error('导出数据失败:', error);
            alert('导出数据失败: ' + error.message);
        }
    }

    // 导入数据
    importData(file) {
        const reader = new FileReader();
        
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                
                // 验证数据格式
                if (!this.validateImportData(data)) {
                    alert('数据格式不正确，无法导入');
                    return;
                }
                
                if (confirm('导入数据将覆盖当前所有数据，确定要继续吗？')) {
                    // 保存导入的数据
                    dataManager.saveData(data);
                    alert('数据导入成功！页面将重新加载...');
                    
                    // 刷新页面显示新数据
                    setTimeout(() => {
                        location.reload();
                    }, 1000);
                }
            } catch (error) {
                console.error('解析数据失败:', error);
                alert('解析数据失败: ' + error.message);
            }
        };
        
        reader.onerror = () => {
            alert('读取文件失败');
        };
        
        reader.readAsText(file);
    }

    // 验证导入数据格式
    validateImportData(data) {
        return data && 
               Array.isArray(data.furnaces) &&
               typeof data.nextFurnaceId === 'number' &&
               typeof data.nextChannelId === 'number';
    }

    // 重置数据
    resetData() {
        if (confirm('确定要重置所有数据吗？这将删除所有高炉、铁水沟和数据记录，无法恢复！')) {
            if (dataManager.resetData()) {
                alert('数据重置成功！页面将重新加载...');
                setTimeout(() => {
                    location.reload();
                }, 1000);
            } else {
                alert('重置数据失败');
            }
        }
    }

    // 更新数据统计信息
    updateDataStats() {
        try {
            const stats = dataManager.getDataStats();
            const statsElement = document.getElementById('dataStats');
            
            if (stats && statsElement) {
                statsElement.innerHTML = `
                    📊 数据统计: 
                    ${stats.furnaceCount} 座高炉 | 
                    ${stats.totalChannels} 条铁水沟 | 
                    ${stats.totalRecords} 条数据记录
                `;
            } else if (statsElement) {
                statsElement.textContent = '暂无数据';
            }
        } catch (error) {
            console.error('更新数据统计时出错:', error);
        }
    }

    // 保存当前数据到JSON文件
    async saveCurrentData() {
        try {
            // 获取当前数据
            const data = dataManager.getData();
            if (!data) {
                alert('没有数据可保存');
                return;
            }

            // 使用文件数据管理器保存数据
            const success = await fileDataManager.saveDataToFile(data);
            
            if (success) {
                alert('数据保存成功！当前所有数据已保存到 furnace-data.json 文件中。');
                console.log('数据保存成功到 furnace-data.json');
            } else {
                alert('数据保存失败，请检查控制台错误信息。');
            }
        } catch (error) {
            console.error('保存数据失败:', error);
            alert('保存数据失败: ' + error.message);
        }
    }
}

// 创建全局应用实例
const app = new FurnaceSystemApp();

// 当DOM加载完成后初始化应用
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM加载完成，开始初始化应用');
    try {
        // 应用已经在构造函数中初始化
    } catch (error) {
        console.error('应用初始化失败:', error);
        const carousel = document.getElementById('furnaceCarousel');
        if (carousel) {
            carousel.innerHTML = `<div style="background: #f8d7da; color: #721c24; padding: 20px; border-radius: 5px; text-align: center;">系统初始化失败: ${error.message}</div>`;
        }
    }
});
