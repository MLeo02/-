class Player {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = 50;
        this.height = 50;
        this.x = 100;
        this.y = canvas.height - this.height - 20;
        this.gravity = 0.8;
        this.velocity = 0;
        this.jumpForce = -15;
        this.isJumping = false;
        this.color = '#FF6B6B';
        this.shadowBlur = 15;
        this.maxJumpHeight = 200; // 最大跳跃高度（距离地面的高度）
    }

    jump() {
        // 保持连跳功能 - 允许在任何状态下跳跃
        // 但检查是否在合理高度范围内
        const currentHeight = this.canvas.height - this.height - 20 - this.y;
        if (currentHeight < this.maxJumpHeight) {
            this.velocity = this.jumpForce;
            this.isJumping = true;
        }
    }

    update() {
        // 应用重力
        this.velocity += this.gravity;
        this.y += this.velocity;

        // 地面碰撞检测
        if (this.y >= this.canvas.height - this.height - 40) {
            this.y = this.canvas.height - this.height - 40;
            this.velocity = 0;
            this.isJumping = false;
        }

        // 限制跳跃高度 - 不能超出游戏画布顶部
        const maxY = this.canvas.height - this.height - 40 - this.maxJumpHeight;
        if (this.y < maxY) {
            this.y = maxY;
            this.velocity = 0; // 到达最高点时速度归零
        }
    }

    draw() {
        // 绘制阴影
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        this.ctx.shadowBlur = this.shadowBlur;
        this.ctx.shadowOffsetX = 5;
        this.ctx.shadowOffsetY = 5;

        // 绘制玩家身体
        this.ctx.fillStyle = this.color;
        this.ctx.fillRect(this.x, this.y, this.width, this.height);

        // 绘制玩家面部特征
        this.ctx.fillStyle = 'white';
        this.ctx.fillRect(this.x + 10, this.y + 10, 10, 10); // 左眼
        this.ctx.fillRect(this.x + 30, this.y + 10, 10, 10); // 右眼
        
        this.ctx.fillStyle = '#333';
        this.ctx.fillRect(this.x + 15, this.y + 30, 20, 5); // 嘴巴

        // 重置阴影
        this.ctx.shadowBlur = 0;
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 0;
        
        // 绘制跳跃高度指示线（调试用）
        this.drawJumpHeightIndicator();
    }

    drawJumpHeightIndicator() {
        // 绘制最大跳跃高度线
        const maxY = this.canvas.height - this.height - 20 - this.maxJumpHeight;
        this.ctx.strokeStyle = 'rgba(255, 0, 0, 0.3)';
        this.ctx.setLineDash([5, 5]);
        this.ctx.beginPath();
        this.ctx.moveTo(0, maxY);
        this.ctx.lineTo(this.canvas.width, maxY);
        this.ctx.stroke();
        this.ctx.setLineDash([]);
        
        // 绘制当前高度指示
        const currentHeight = this.canvas.height - this.height - 20 - this.y;
        const heightPercentage = Math.min(100, (currentHeight / this.maxJumpHeight) * 100);
        
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.font = '12px Arial';
        this.ctx.fillText(`跳跃高度: ${Math.round(heightPercentage)}%`, this.x + this.width + 10, this.y + this.height / 2);
    }

    reset() {
        this.y = this.canvas.height - this.height - 20;
        this.velocity = 0;
        this.isJumping = false;
    }
}