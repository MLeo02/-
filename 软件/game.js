class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.player = new Player(this.canvas);
        this.obstacles = [];
        this.gameRunning = false;
        this.animationId = null;
        this.score = 0;
        this.highScore = parseInt(localStorage.getItem('highScore')) || 0;
        this.gameSpeed = 2;
        this.baseSpeed = 2; // 固定初速度，所有关卡相同
        this.obstacleTimer = 0;
        this.obstacleInterval = 250; // 增加初始间隔，确保障害物距离
        this.gameTime = 0;
        this.difficultyLevel = 1;
        this.noviceProtection = true;
        this.minObstacleDistance = 200; // 最小障碍物间距
        
        // 关卡系统 - 固定初速度，通过其他参数调整难度
        this.currentLevel = 1;
        this.maxLevel = 5;
        this.levelConfigs = {
            1: { 
                name: "新手训练营", 
                targetScore: 10, 
                baseSpeed: 2, // 固定为2
                obstacleInterval: 250, // 最大间隔，最容易通过
                noviceProtection: true,
                obstacleDensity: 0.3,
                maxObstacles: 2,
                minDistance: 250 // 最大间距
            },
            2: { 
                name: "初级挑战", 
                targetScore: 20, 
                baseSpeed: 2, // 固定为2
                obstacleInterval: 200, 
                noviceProtection: false,
                obstacleDensity: 0.4,
                maxObstacles: 3,
                minDistance: 200
            },
            3: { 
                name: "中级考验", 
                targetScore: 30, 
                baseSpeed: 2, // 固定为2
                obstacleInterval: 160, 
                noviceProtection: false,
                obstacleDensity: 0.5,
                maxObstacles: 4,
                minDistance: 180
            },
            4: { 
                name: "高级冒险", 
                targetScore: 40, 
                baseSpeed: 2, // 固定为2
                obstacleInterval: 130, 
                noviceProtection: false,
                obstacleDensity: 0.6,
                maxObstacles: 5,
                minDistance: 150
            },
            5: { 
                name: "终极挑战", 
                targetScore: 50, 
                baseSpeed: 2, // 固定为2
                obstacleInterval: 100, 
                noviceProtection: false,
                obstacleDensity: 0.7,
                maxObstacles: 6,
                minDistance: 120
            }
        };
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.updateLevelDisplay(); // 初始化时更新关卡显示
        this.updateHighScoreDisplay();
        this.drawStartScreen();
    }

    setupEventListeners() {
        document.getElementById('startBtn').addEventListener('click', () => this.startGame());
        document.getElementById('restartBtn').addEventListener('click', () => this.restartGame());
        document.getElementById('nextLevelBtn').addEventListener('click', () => this.nextLevel());
        
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                if (!this.gameRunning) {
                    this.startGame();
                } else {
                    this.player.jump();
                }
                e.preventDefault();
            }
        });
    }

    startGame() {
        if (this.gameRunning) return;
        
        const levelConfig = this.levelConfigs[this.currentLevel];
        this.baseSpeed = 2; // 强制设置为固定初速度2
        this.obstacleInterval = levelConfig.obstacleInterval;
        this.noviceProtection = levelConfig.noviceProtection;
        
        this.gameRunning = true;
        this.score = 0;
        this.gameTime = 0;
        this.difficultyLevel = 1;
        this.obstacles = [];
        this.obstacleTimer = 0;
        this.gameSpeed = this.baseSpeed; // 使用固定初速度
        
        // 优化按钮显示逻辑
        document.getElementById('startBtn').style.display = 'none';
        document.getElementById('restartBtn').style.display = 'inline-block';
        document.getElementById('nextLevelBtn').style.display = 'none'; // 开始游戏时隐藏下一关按钮
        document.getElementById('gameOver').style.display = 'none';
        document.getElementById('levelComplete').style.display = 'none';
        
        this.updateScoreDisplay();
        this.gameLoop();
    }

    restartGame() {
        this.startGame();
    }

    nextLevel() {
        if (this.currentLevel < this.maxLevel) {
            this.currentLevel++;
            this.updateLevelDisplay();
            this.startGame();
        }
    }

    gameLoop() {
        if (!this.gameRunning) return;
        
        this.update();
        this.draw();
        this.animationId = requestAnimationFrame(() => this.gameLoop());
    }

    update() {
        this.gameTime += 16; // 假设60fps，每帧约16ms
        
        // 更新玩家
        this.player.update();
        
        // 检查关卡完成条件
        if (this.score >= this.levelConfigs[this.currentLevel].targetScore) {
            this.completeLevel();
            return;
        }
        
        this.updateGameSpeed();
        
        // 生成障碍物 - 优化生成逻辑
        this.obstacleTimer++;
        const levelConfig = this.levelConfigs[this.currentLevel];
        
        // 检查是否达到最大障碍物数量
        if (this.obstacles.length < levelConfig.maxObstacles) {
            if (this.obstacleTimer > this.obstacleInterval) {
                // 检查与最近障碍物的距离
                const canGenerate = this.canGenerateObstacle(levelConfig.minDistance);
                
                if (canGenerate && Math.random() < levelConfig.obstacleDensity) {
                    this.obstacles.push(new Obstacle(this.canvas, this.gameSpeed, this.currentLevel));
                }
                this.obstacleTimer = 0;
                
                // 动态调整障碍物生成间隔
                this.updateObstacleInterval();
            }
        }

        // 更新障碍物
        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            const obstacle = this.obstacles[i];
            obstacle.update();

            // 检测碰撞（新手保护期内不检测碰撞）
            if (!this.noviceProtection && obstacle.collidesWith(this.player)) {
                this.gameOver();
                return;
            }

            // 检测得分（当玩家越过障碍物时）
            if (!obstacle.passed && obstacle.x + obstacle.width < this.player.x) {
                obstacle.passed = true;
                this.score++;
                this.updateScoreDisplay();
                
                // 每得10分增加难度等级（降低难度提升频率）
                if (this.score % 10 === 0) {
                    this.difficultyLevel++;
                }
            }

            // 移除屏幕外的障碍物
            if (obstacle.isOffScreen()) {
                this.obstacles.splice(i, 1);
            }
        }
    }

    canGenerateObstacle(minDistance) {
        if (this.obstacles.length === 0) {
            return true; // 没有障碍物时可以直接生成
        }
        
        // 找到最近的障碍物
        const nearestObstacle = this.obstacles.reduce((nearest, current) => {
            return current.x > nearest.x ? current : nearest;
        });
        
        // 计算与最近障碍物的距离
        const distance = this.canvas.width - nearestObstacle.x;
        
        // 确保障害物之间有足够距离
        return distance >= minDistance;
    }

    updateObstacleInterval() {
        const levelConfig = this.levelConfigs[this.currentLevel];
        
        // 新手保护期内障碍物间隔更大
        const noviceBonus = this.noviceProtection ? 80 : 0;
        
        // 基础间隔（基于关卡配置和难度等级调整）
        const baseInterval = levelConfig.obstacleInterval - (this.difficultyLevel - 1) * 3 + noviceBonus;
        
        // 基于速度的间隔调整（更平缓）
        const speedFactor = Math.max(0.6, 1 - (this.gameSpeed - 2) / 20);
        
        // 基于时间的间隔调整（更长的适应期）
        const timeFactor = Math.max(0.5, 1 - this.gameTime / 15000);
        
        // 最终障碍物生成间隔（保证足够的反应时间）
        this.obstacleInterval = Math.max(80, baseInterval * speedFactor * timeFactor);
    }

    updateGameSpeed() {
        // 固定基础速度为2，不再随时间增长
        const fixedBaseSpeed = 2;
        
        // 新手保护期内速度增长较慢
        const noviceMultiplier = this.noviceProtection ? 0.3 : 1;
        
        // 基于时间的速度增长（更平缓的增长，但基础速度固定）
        const timeBasedSpeed = (this.gameTime / 1500) * 0.3 * noviceMultiplier;
        
        // 基于分数的速度加成（更小的加成）
        const scoreBasedSpeed = this.score * 0.015;
        
        // 基于难度等级的速度加成（更平缓的难度提升）
        const difficultySpeed = (this.difficultyLevel - 1) * 0.2;
        
        // 综合计算最终速度（限制最大速度），基础速度固定为2
        this.gameSpeed = Math.min(10, fixedBaseSpeed + timeBasedSpeed + scoreBasedSpeed + difficultySpeed);
        
        // 更新障碍物速度
        this.obstacles.forEach(obstacle => {
            obstacle.speed = this.gameSpeed;
        });
    }

    draw() {
        // 清空画布
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制背景
        this.drawBackground();
        
        // 绘制玩家和障碍物
        this.player.draw();
        this.obstacles.forEach(obstacle => obstacle.draw());
        
        // 绘制分数和关卡信息
        this.drawScore();
    }

    drawBackground() {
        // 根据关卡改变背景颜色
        const levelColors = {
            1: ['#87CEEB', '#E0F7FF'], // 新手 - 浅蓝色
            2: ['#64B5F6', '#BBDEFB'], // 初级 - 蓝色
            3: ['#4CAF50', '#C8E6C9'], // 中级 - 绿色
            4: ['#FF9800', '#FFE0B2'], // 高级 - 橙色
            5: ['#F44336', '#FFCDD2']  // 终极 - 红色
        };
        
        const colors = levelColors[this.currentLevel] || levelColors[1];
        
        // 天空渐变
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        gradient.addColorStop(0, colors[0]);
        gradient.addColorStop(1, colors[1]);
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // 地面
        this.ctx.fillStyle = '#8BC34A';
        this.ctx.fillRect(0, this.canvas.height - 20, this.canvas.width, 20);
        
        // 地面纹理
        this.ctx.fillStyle = '#7CB342';
        for (let i = 0; i < this.canvas.width; i += 20) {
            this.ctx.fillRect(i, this.canvas.height - 20, 10, 5);
        }

        // 云朵
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        this.drawCloud(100, 50, 60);
        this.drawCloud(300, 80, 40);
        this.drawCloud(600, 60, 50);
    }

    drawCloud(x, y, size) {
        this.ctx.beginPath();
        this.ctx.arc(x, y, size * 0.5, 0, Math.PI * 2);
        this.ctx.arc(x + size * 0.3, y - size * 0.2, size * 0.4, 0, Math.PI * 2);
        this.ctx.arc(x + size * 0.6, y, size * 0.5, 0, Math.PI * 2);
        this.ctx.fill();
    }

    drawScore() {
        const levelConfig = this.levelConfigs[this.currentLevel];
        
        this.ctx.fillStyle = '#333';
        this.ctx.font = '20px Arial';
        this.ctx.fillText(`关卡: ${levelConfig.name}`, 20, 30);
        this.ctx.fillText(`目标: ${this.score}/${levelConfig.targetScore}`, 20, 60);
        this.ctx.fillText(`得分: ${this.score}`, 20, 90);
        this.ctx.fillText(`速度: ${this.gameSpeed.toFixed(1)}`, 20, 120);
        this.ctx.fillText(`难度: ${this.difficultyLevel}`, 20, 150);
        
        // 显示新手保护状态
        if (this.noviceProtection) {
            this.ctx.fillStyle = '#4CAF50';
            this.ctx.fillText('新手保护中', 20, 180);
        }
    }

    drawStartScreen() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.drawBackground();
        
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(this.canvas.width / 2 - 200, this.canvas.height / 2 - 120, 400, 240);
        
        this.ctx.fillStyle = 'white';
        this.ctx.font = '28px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('跑酷小游戏 - 闯关模式', this.canvas.width / 2, this.canvas.height / 2 - 70);
        
        const levelConfig = this.levelConfigs[this.currentLevel];
        this.ctx.font = '20px Arial';
        this.ctx.fillText(`当前关卡: ${levelConfig.name}`, this.canvas.width / 2, this.canvas.height / 2 - 30);
        this.ctx.fillText(`目标分数: ${levelConfig.targetScore}`, this.canvas.width / 2, this.canvas.height / 2);
        
        this.ctx.font = '16px Arial';
        this.ctx.fillText('按空格键开始游戏', this.canvas.width / 2, this.canvas.height / 2 + 40);
        this.ctx.fillText('空格键跳跃，避开障碍物', this.canvas.width / 2, this.canvas.height / 2 + 70);
        this.ctx.textAlign = 'left';
    }

    completeLevel() {
        this.gameRunning = false;
        cancelAnimationFrame(this.animationId);

        // 更新最高分
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('highScore', this.highScore);
            this.updateHighScoreDisplay();
        }

        // 显示关卡完成界面
        document.getElementById('level-complete-name').textContent = this.levelConfigs[this.currentLevel].name;
        document.getElementById('level-complete-score').textContent = this.score;
        document.getElementById('levelComplete').style.display = 'block';
        
        // 优化按钮显示逻辑：只要不是最后一关就显示下一关按钮
        if (this.currentLevel < this.maxLevel) {
            document.getElementById('nextLevelBtn').style.display = 'inline-block';
            document.getElementById('nextLevelBtn').textContent = `进入${this.levelConfigs[this.currentLevel + 1].name}`;
        } else {
            document.getElementById('nextLevelBtn').style.display = 'none';
        }
        
        // 隐藏其他按钮
        document.getElementById('startBtn').style.display = 'none';
        document.getElementById('restartBtn').style.display = 'none';
        
        // 绘制关卡完成画面
        this.ctx.fillStyle = 'rgba(76, 175, 80, 0.9)';
        this.ctx.fillRect(this.canvas.width / 2 - 180, this.canvas.height / 2 - 90, 360, 180);
        
        this.ctx.fillStyle = 'white';
        this.ctx.font = '28px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('关卡完成!', this.canvas.width / 2, this.canvas.height / 2 - 50);
        this.ctx.font = '20px Arial';
        this.ctx.fillText(`${this.levelConfigs[this.currentLevel].name}`, this.canvas.width / 2, this.canvas.height / 2 - 15);
        this.ctx.fillText(`得分: ${this.score}`, this.canvas.width / 2, this.canvas.height / 2 + 20);
        
        if (this.currentLevel < this.maxLevel) {
            this.ctx.font = '16px Arial';
            this.ctx.fillText(`点击进入${this.levelConfigs[this.currentLevel + 1].name}`, this.canvas.width / 2, this.canvas.height / 2 + 55);
        } else {
            this.ctx.font = '16px Arial';
            this.ctx.fillText('恭喜完成所有关卡!', this.canvas.width / 2, this.canvas.height / 2 + 55);
        }
        this.ctx.textAlign = 'left';
    }

    gameOver() {
        this.gameRunning = false;
        cancelAnimationFrame(this.animationId);

        // 更新最高分
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('highScore', this.highScore);
            this.updateHighScoreDisplay();
        }

        // 显示游戏结束界面
        document.getElementById('final-score').textContent = this.score;
        document.getElementById('final-level').textContent = this.currentLevel;
        document.getElementById('gameOver').style.display = 'block';
        
        // 绘制游戏结束画面
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(this.canvas.width / 2 - 180, this.canvas.height / 2 - 90, 360, 180);
        
        this.ctx.fillStyle = 'white';
        this.ctx.font = '28px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('游戏结束!', this.canvas.width / 2, this.canvas.height / 2 - 50);
        this.ctx.font = '20px Arial';
        this.ctx.fillText(`关卡: ${this.levelConfigs[this.currentLevel].name}`, this.canvas.width / 2, this.canvas.height / 2 - 15);
        this.ctx.fillText(`得分: ${this.score}`, this.canvas.width / 2, this.canvas.height / 2 + 20);
        this.ctx.font = '16px Arial';
        this.ctx.fillText('点击重新开始', this.canvas.width / 2, this.canvas.height / 2 + 55);
        this.ctx.textAlign = 'left';
    }

    updateScoreDisplay() {
        document.getElementById('score').textContent = this.score;
    }

    updateHighScoreDisplay() {
        document.getElementById('high-score').textContent = this.highScore;
    }

    updateLevelDisplay() {
        document.getElementById('current-level').textContent = this.currentLevel;
        document.getElementById('max-level').textContent = this.maxLevel; // 修复最大关卡数显示
    }
}

// 初始化游戏
const game = new Game();