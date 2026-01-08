class Obstacle {
    constructor(canvas, speed, level = 1) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.level = level;
        this.speed = speed;
        this.passed = false;
        
        // 根据关卡设置不同类型的障碍物
        this.setupObstacleType();
    }

    setupObstacleType() {
        const types = this.getObstacleTypes();
        const type = types[Math.floor(Math.random() * types.length)];
        
        switch(type) {
            case 'single':
                this.width = 30;
                this.height = Math.random() * 40 + 20; // 降低高度范围，更容易跳跃
                this.x = this.canvas.width;
                this.y = this.canvas.height - this.height - 20;
                this.color = this.getRandomColor();
                break;
                
            case 'double':
                this.width = 50; // 稍微减小宽度
                this.height = Math.random() * 35 + 15;
                this.x = this.canvas.width;
                this.y = this.canvas.height - this.height - 20;
                this.color = this.getRandomColor();
                break;
                
            case 'low':
                this.width = 35;
                this.height = Math.random() * 15 + 10; // 很低的障碍物
                this.x = this.canvas.width;
                this.y = this.canvas.height - this.height - 20;
                this.color = this.getRandomColor();
                break;
                
            case 'high':
                this.width = 25;
                this.height = Math.random() * 50 + 40; // 降低最高高度
                this.x = this.canvas.width;
                this.y = this.canvas.height - this.height - 20;
                this.color = this.getRandomColor();
                break;
                
            case 'moving':
                this.width = 30;
                this.height = Math.random() * 35 + 25;
                this.x = this.canvas.width;
                this.y = this.canvas.height - this.height - 20;
                this.color = this.getRandomColor();
                this.moving = true;
                this.movingDirection = 1;
                this.movingSpeed = 0.3; // 降低移动速度
                break;
                
            case 'gap':
                this.width = 20;
                this.height = Math.random() * 45 + 30; // 降低高度
                this.x = this.canvas.width;
                this.y = this.canvas.height - this.height - 20;
                this.color = this.getRandomColor();
                this.hasGap = true;
                this.gapHeight = 20; // 增加缺口高度
                break;
        }
    }

    getObstacleTypes() {
        // 根据关卡解锁不同类型的障碍物
        const baseTypes = ['single', 'low']; // 初始包含低障碍物，更容易通过
        
        if (this.level >= 2) baseTypes.push('double');
        if (this.level >= 3) baseTypes.push('high');
        if (this.level >= 4) baseTypes.push('moving');
        if (this.level >= 5) baseTypes.push('gap');
        
        return baseTypes;
    }

    getRandomColor() {
        const colors = ['#4ECDC4', '#45B7D1', '#96CEB4', '#FECA57', '#FF9FF3', '#FF6B6B', '#48DBFB', '#1DD1A1'];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    update() {
        this.x -= this.speed;
        
        // 移动障碍物（如果设置了移动属性）
        if (this.moving) {
            this.y += this.movingSpeed * this.movingDirection;
            if (this.y <= this.canvas.height - this.height - 50 || 
                this.y >= this.canvas.height - this.height - 20) {
                this.movingDirection *= -1;
            }
        }
    }

    draw() {
        // 绘制阴影
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        this.ctx.shadowBlur = 10;
        this.ctx.shadowOffsetX = 3;
        this.ctx.shadowOffsetY = 3;

        // 绘制障碍物主体
        this.ctx.fillStyle = this.color;
        this.ctx.fillRect(this.x, this.y, this.width, this.height);

        // 绘制障碍物纹理
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.fillRect(this.x + 5, this.y + 5, this.width - 10, 5);

        // 如果是缺口障碍物，绘制缺口
        if (this.hasGap) {
            this.ctx.fillStyle = '#87CEEB'; // 天空颜色
            const gapY = this.y + this.height / 2 - this.gapHeight / 2;
            this.ctx.fillRect(this.x, gapY, this.width, this.gapHeight);
        }

        // 如果是移动障碍物，绘制移动标记
        if (this.moving) {
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            this.ctx.fillRect(this.x + this.width/2 - 5, this.y - 15, 10, 10);
        }

        // 重置阴影
        this.ctx.shadowBlur = 0;
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 0;
    }

    isOffScreen() {
        return this.x + this.width < 0;
    }

    collidesWith(player) {
        // 如果是缺口障碍物，检查缺口区域
        if (this.hasGap) {
            const gapY = this.y + this.height / 2 - this.gapHeight / 2;
            const gapBottom = gapY + this.gapHeight;
            
            // 检查玩家是否在缺口区域
            if (player.y + player.height > gapY && player.y < gapBottom) {
                return false; // 在缺口区域，不碰撞
            }
        }
        
        return player.x < this.x + this.width &&
               player.x + player.width > this.x &&
               player.y < this.y + this.height &&
               player.y + player.height > this.y;
    }
}