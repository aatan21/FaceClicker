class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
    }

    preload() {
        ['purple', 'blue', 'green', 'pink', 'red', 'yellow'].forEach(color => {
            this.load.image(`${color}_circle`, `assets/${color}_body_circle.png`);
        });
        this.load.image('face_smile', 'assets/face_smile_open_eye.png');
        this.load.image('face_frown', 'assets/face_frown_open_eye.png');
        this.load.image('face_grimace', 'assets/face_grimace_open_eye.png');
    }

    create() {
        this.COLORS = ['purple', 'blue', 'green', 'pink', 'red', 'yellow'];
        this.EXPRESSIONS = ['smile', 'frown', 'grimace'];
        this.EXPRESSION_ADJ = { smile: 'smiling', frown: 'frowning', grimace: 'grimacing' };

        this.round = 0;
        this.score = 0;
        this.streak = 0;
        this.bestStreak = 0;

        this.showTitle();
    }

    showTitle() {
        this.clearScene();

        this.add.rectangle(400, 300, 800, 600, 0xecf0f1);

        this.add.text(400, 160, 'FaceClicker', {
            fontSize: '64px', fontStyle: 'bold', color: '#2c3e50', fontFamily: 'Arial'
        }).setOrigin(0.5);

        this.add.text(400, 225, 'Find the right faces in the crowd!', {
            fontSize: '22px', color: '#7f8c8d', fontFamily: 'Arial'
        }).setOrigin(0.5);

        const demoData = [
            { color: 'purple', expression: 'smile' },
            { color: 'blue', expression: 'frown' },
            { color: 'green', expression: 'grimace' },
            { color: 'pink', expression: 'smile' },
            { color: 'red', expression: 'frown' },
            { color: 'yellow', expression: 'grimace' }
        ];
        demoData.forEach((d, i) => {
            const x = 140 + i * 105;
            const c = this.add.container(x, 330);
            c.add([
                this.add.image(0, 0, `${d.color}_circle`).setScale(0.3),
                this.add.image(0, 0, `face_${d.expression}`).setScale(0.3)
            ]);
            this.tweens.add({
                targets: c, y: 326,
                duration: 600 + Math.random() * 400,
                yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
                delay: i * 80
            });
        });

        this.add.text(400, 430, 'One wrong click and you lose the round!', {
            fontSize: '16px', color: '#e74c3c', fontFamily: 'Arial'
        }).setOrigin(0.5);

        this.add.text(400, 460, 'Some rounds require clicking in a specific order.', {
            fontSize: '16px', color: '#7f8c8d', fontFamily: 'Arial'
        }).setOrigin(0.5);

        const btn = this.add.text(400, 530, '  Play  ', {
            fontSize: '32px', color: '#ffffff', backgroundColor: '#2ecc71',
            fontFamily: 'Arial', padding: { x: 24, y: 12 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        btn.on('pointerover', () => btn.setStyle({ backgroundColor: '#27ae60' }));
        btn.on('pointerout', () => btn.setStyle({ backgroundColor: '#2ecc71' }));
        btn.on('pointerdown', () => this.startNewRound());
    }

    startNewRound() {
        this.round++;
        this.initRound();
    }

    retryRound() {
        this.initRound();
    }

    initRound() {
        this.state = 'playing';
        this.clickedIndices = new Set();
        this.clickedCount = 0;
        this.currentStep = 0;
        this.wrongIndex = -1;

        this.generateRound();
        this.generateGrid();
        this.renderScene();
    }

    generateRound() {
        if (this.round <= 2) {
            this.generateAllRound(false);
        } else if (this.round <= 5) {
            this.generateAllRound(true);
        } else if (this.round <= 8) {
            Math.random() < 0.5 ? this.generateAllRound(true) : this.generateSequenceRound(2);
        } else {
            const r = Math.random();
            if (r < 0.25) this.generateAllRound(true);
            else if (r < 0.6) this.generateSequenceRound(2);
            else this.generateSequenceRound(3);
        }
    }

    generateAllRound(twoAttributes) {
        this.roundType = 'all';
        const color = this.pick(this.COLORS);
        const expression = this.pick(this.EXPRESSIONS);

        if (twoAttributes) {
            this.criteria = { color, expression };
            this.promptText = `Click all ${color} ${this.EXPRESSION_ADJ[expression]} faces`;
        } else {
            if (Math.random() < 0.5) {
                this.criteria = { color };
                this.promptText = `Click all ${color} faces`;
            } else {
                this.criteria = { expression };
                this.promptText = `Click all ${this.EXPRESSION_ADJ[expression]} faces`;
            }
        }
    }

    generateSequenceRound(numSteps) {
        this.roundType = 'sequence';
        this.sequenceSteps = [];
        let lastType = null;

        for (let i = 0; i < numSteps; i++) {
            let useExpression = lastType !== 'expression';
            if (lastType === 'color' && lastType !== null) useExpression = true;
            if (lastType === 'expression' && lastType !== null && Math.random() < 0.4) useExpression = false;

            if (useExpression) {
                this.sequenceSteps.push({ expression: this.pick(this.EXPRESSIONS) });
                lastType = 'expression';
            } else {
                this.sequenceSteps.push({ color: this.pick(this.COLORS) });
                lastType = 'color';
            }
        }

        const parts = this.sequenceSteps.map((s, i) => {
            const label = s.expression ? this.cap(s.expression) : this.cap(s.color);
            return `${i + 1}. ${label}`;
        });
        this.promptText = `Click in order:  ${parts.join('  \u2192  ')}`;
    }

    generateGrid() {
        this.gridFaces = [];

        if (this.roundType === 'all') {
            const matchCount = 3 + Math.floor(Math.random() * 3);
            for (let i = 0; i < 25; i++) {
                if (i < matchCount) {
                    this.gridFaces.push({
                        color: this.criteria.color || this.pick(this.COLORS),
                        expression: this.criteria.expression || this.pick(this.EXPRESSIONS)
                    });
                } else {
                    let face;
                    do {
                        face = { color: this.pick(this.COLORS), expression: this.pick(this.EXPRESSIONS) };
                    } while (this.matches(face, this.criteria));
                    this.gridFaces.push(face);
                }
            }
            this.shuffle(this.gridFaces);
            this.targetCount = matchCount;
        } else {
            for (let i = 0; i < 25; i++) {
                this.gridFaces.push({ color: this.pick(this.COLORS), expression: this.pick(this.EXPRESSIONS) });
            }
            const reserved = new Set();
            this.sequenceSteps.forEach(step => {
                let idx;
                do { idx = Math.floor(Math.random() * 25); } while (reserved.has(idx));
                reserved.add(idx);
                this.gridFaces[idx] = {
                    color: step.color || this.pick(this.COLORS),
                    expression: step.expression || this.pick(this.EXPRESSIONS)
                };
            });
            this.targetCount = this.sequenceSteps.length;
        }
    }

    renderScene() {
        this.clearScene();

        this.add.rectangle(400, 300, 800, 600, 0xecf0f1);
        this.add.rectangle(400, 48, 800, 96, 0xffffff);

        this.add.text(20, 8, `Round ${this.round}`, {
            fontSize: '22px', fontStyle: 'bold', color: '#2c3e50', fontFamily: 'Arial'
        });
        this.add.text(20, 38, `Score: ${this.score}`, {
            fontSize: '16px', color: '#7f8c8d', fontFamily: 'Arial'
        });

        const streakColor = this.streak >= 3 ? '#e74c3c' : this.streak >= 1 ? '#f39c12' : '#95a5a6';
        this.add.text(780, 8, `Streak: ${this.streak}`, {
            fontSize: '16px', color: streakColor, fontFamily: 'Arial'
        }).setOrigin(1, 0);
        this.add.text(780, 28, `Best: ${this.bestStreak}`, {
            fontSize: '12px', color: '#bdc3c7', fontFamily: 'Arial'
        }).setOrigin(1, 0);

        this.add.text(400, 60, this.promptText, {
            fontSize: '18px', fontStyle: 'bold', color: '#2c3e50',
            fontFamily: 'Arial', align: 'center', wordWrap: { width: 760 }
        }).setOrigin(0.5, 0);

        if (this.roundType === 'all') {
            this.progressText = this.add.text(400, 82, `${this.clickedCount} / ${this.targetCount} found`, {
                fontSize: '14px', color: '#95a5a6', fontFamily: 'Arial'
            }).setOrigin(0.5, 0);
        } else {
            const stepLabel = this.getCurrentStepLabel();
            this.progressText = this.add.text(400, 78, `Step ${this.currentStep + 1} of ${this.sequenceSteps.length}`, {
                fontSize: '13px', color: '#95a5a6', fontFamily: 'Arial'
            }).setOrigin(0.5, 0);
            this.stepLabel = this.add.text(400, 93, `Now click: ${stepLabel}`, {
                fontSize: '15px', fontStyle: 'bold', color: '#3498db', fontFamily: 'Arial'
            }).setOrigin(0.5, 0);
        }

        this.add.rectangle(400, 104, 760, 1, 0xd5dbdb);

        const cellW = 120, cellH = 92;
        const gridW = 5 * cellW;
        const ox = (800 - gridW) / 2 + cellW / 2;
        const oy = 122 + cellH / 2;
        const faceScale = 0.38;

        this.containers = [];
        this.bodySprites = [];

        this.gridFaces.forEach((face, idx) => {
            const col = idx % 5, row = Math.floor(idx / 5);
            const x = ox + col * cellW;
            const y = oy + row * cellH;

            const container = this.add.container(x, y);
            const body = this.add.image(0, 0, `${face.color}_circle`).setScale(faceScale);
            const faceImg = this.add.image(0, 0, `face_${face.expression}`).setScale(faceScale);
            container.add([body, faceImg]);

            container.setSize(body.displayWidth, body.displayHeight);
            container.setInteractive({ useHandCursor: true });

            container.on('pointerdown', () => this.handleClick(idx));

            container.on('pointerover', () => {
                if (this.state === 'playing' && !this.clickedIndices.has(idx)) {
                    this.tweens.add({ targets: container, scaleX: 1.12, scaleY: 1.12, duration: 80 });
                }
            });
            container.on('pointerout', () => {
                if (!this.clickedIndices.has(idx)) {
                    this.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 80 });
                }
            });

            container.setScale(0);
            this.tweens.add({
                targets: container, scaleX: 1, scaleY: 1,
                duration: 250, ease: 'Back.easeOut', delay: idx * 25
            });

            this.tweens.add({
                targets: container, y: y + 2,
                duration: 700 + Math.random() * 500,
                yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
                delay: idx * 30
            });

            this.containers[idx] = container;
            this.bodySprites[idx] = body;
        });
    }

    handleClick(idx) {
        if (this.state !== 'playing' || this.clickedIndices.has(idx)) return;

        const face = this.gridFaces[idx];

        if (this.roundType === 'all') {
            if (this.matches(face, this.criteria)) {
                this.onCorrect(idx);
                this.clickedCount++;
                this.progressText.setText(`${this.clickedCount} / ${this.targetCount} found`);
                if (this.clickedCount >= this.targetCount) this.onSuccess();
            } else {
                this.wrongIndex = idx;
                this.onWrong(idx);
            }
        } else {
            const step = this.sequenceSteps[this.currentStep];
            if (this.matches(face, step)) {
                this.onCorrect(idx);
                this.currentStep++;
                if (this.currentStep >= this.sequenceSteps.length) {
                    this.onSuccess();
                } else {
                    this.progressText.setText(`Step ${this.currentStep + 1} of ${this.sequenceSteps.length}`);
                    this.stepLabel.setText(`Now click: ${this.getCurrentStepLabel()}`);
                }
            } else {
                this.wrongIndex = idx;
                this.onWrong(idx);
            }
        }
    }

    getCurrentStepLabel() {
        if (!this.sequenceSteps || this.currentStep >= this.sequenceSteps.length) return '';
        const step = this.sequenceSteps[this.currentStep];
        if (step.expression) return this.EXPRESSION_ADJ[step.expression] + ' face';
        return step.color + ' face';
    }

    onCorrect(idx) {
        this.clickedIndices.add(idx);
        const container = this.containers[idx];

        this.bodySprites[idx].setTint(0x88ff88);
        this.tweens.add({
            targets: container, scaleX: 0.85, scaleY: 0.85,
            duration: 150, ease: 'Back.easeOut'
        });

        const check = this.add.text(container.x, container.y - 38, '\u2713', {
            fontSize: '28px', color: '#2ecc71', fontStyle: 'bold', fontFamily: 'Arial'
        }).setOrigin(0.5).setDepth(50);

        this.tweens.add({
            targets: check, y: container.y - 65, alpha: 0,
            duration: 500, ease: 'Cubic.easeOut',
            onComplete: () => check.destroy()
        });
    }

    onWrong(idx) {
        this.state = 'fail';
        this.streak = 0;

        const container = this.containers[idx];
        this.bodySprites[idx].setTint(0xff4444);

        const origX = container.x;
        this.tweens.add({
            targets: container, x: origX + 6,
            duration: 40, yoyo: true, repeat: 4,
            onComplete: () => { container.x = origX; }
        });

        this.tweens.add({
            targets: container, scaleX: 0.85, scaleY: 0.85,
            duration: 200
        });

        this.time.delayedCall(300, () => this.showResult(false));
    }

    onSuccess() {
        this.state = 'success';
        this.streak++;
        if (this.streak > this.bestStreak) this.bestStreak = this.streak;
        const bonus = 100 + (this.streak - 1) * 50;
        this.score += bonus;

        this.containers.forEach((c, i) => {
            if (c && !this.clickedIndices.has(i)) {
                this.tweens.add({
                    targets: c, alpha: 0.15, scaleX: 0.75, scaleY: 0.75,
                    duration: 300
                });
            }
        });

        this.clickedIndices.forEach(i => {
            const c = this.containers[i];
            if (c) {
                this.tweens.add({
                    targets: c, scaleX: 0.95, scaleY: 0.95,
                    duration: 300, ease: 'Back.easeOut', delay: Math.random() * 100
                });
            }
        });

        this.time.delayedCall(400, () => this.showResult(true, bonus));
    }

    showResult(won, bonus) {
        this.add.rectangle(400, 300, 800, 600, 0x000000, won ? 0.25 : 0.4).setDepth(90);

        if (won) {
            this.add.text(400, 230, 'Round Complete!', {
                fontSize: '48px', fontStyle: 'bold', color: '#2ecc71',
                fontFamily: 'Arial', stroke: '#ffffff', strokeThickness: 3
            }).setOrigin(0.5).setDepth(100);

            this.add.text(400, 290, `+${bonus} points`, {
                fontSize: '24px', color: '#27ae60', fontFamily: 'Arial'
            }).setOrigin(0.5).setDepth(100);

            if (this.streak > 1) {
                this.add.text(400, 325, `${this.streak} round streak!`, {
                    fontSize: '18px', color: '#f39c12', fontFamily: 'Arial'
                }).setOrigin(0.5).setDepth(100);
            }

            const nextBtn = this.add.text(400, 400, '  Next Round  ', {
                fontSize: '26px', color: '#ffffff', backgroundColor: '#2ecc71',
                fontFamily: 'Arial', padding: { x: 20, y: 10 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(100);

            nextBtn.on('pointerover', () => nextBtn.setStyle({ backgroundColor: '#27ae60' }));
            nextBtn.on('pointerout', () => nextBtn.setStyle({ backgroundColor: '#2ecc71' }));
            nextBtn.on('pointerdown', () => this.startNewRound());

        } else {
            this.add.text(400, 210, 'Wrong!', {
                fontSize: '52px', fontStyle: 'bold', color: '#e74c3c',
                fontFamily: 'Arial', stroke: '#ffffff', strokeThickness: 3
            }).setOrigin(0.5).setDepth(100);

            this.add.text(400, 268, this.getFailHint(), {
                fontSize: '16px', color: '#bdc3c7', fontFamily: 'Arial',
                align: 'center', wordWrap: { width: 500 }
            }).setOrigin(0.5).setDepth(100);

            this.highlightTargets();

            const retryBtn = this.add.text(400, 420, '  Try Again  ', {
                fontSize: '26px', color: '#ffffff', backgroundColor: '#e74c3c',
                fontFamily: 'Arial', padding: { x: 20, y: 10 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(100);

            retryBtn.on('pointerover', () => retryBtn.setStyle({ backgroundColor: '#c0392b' }));
            retryBtn.on('pointerout', () => retryBtn.setStyle({ backgroundColor: '#e74c3c' }));
            retryBtn.on('pointerdown', () => this.retryRound());

            const menuBtn = this.add.text(400, 475, '  Menu  ', {
                fontSize: '18px', color: '#7f8c8d', backgroundColor: '#ecf0f1',
                fontFamily: 'Arial', padding: { x: 16, y: 8 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(100);

            menuBtn.on('pointerover', () => menuBtn.setStyle({ backgroundColor: '#d5dbdb' }));
            menuBtn.on('pointerout', () => menuBtn.setStyle({ backgroundColor: '#ecf0f1' }));
            menuBtn.on('pointerdown', () => {
                this.round = 0;
                this.score = 0;
                this.streak = 0;
                this.showTitle();
            });
        }
    }

    getFailHint() {
        if (this.roundType === 'all') {
            const needed = this.targetCount - this.clickedCount;
            return `You needed ${needed} more correct face${needed > 1 ? 's' : ''}.\nGreen highlights show what you missed.`;
        }
        const step = this.sequenceSteps[this.currentStep];
        const label = step.expression ? this.EXPRESSION_ADJ[step.expression] + ' face' : step.color + ' face';
        return `You should have clicked a ${label}.\nGreen highlights show valid targets.`;
    }

    highlightTargets() {
        if (this.roundType === 'all') {
            this.gridFaces.forEach((face, idx) => {
                if (this.matches(face, this.criteria) && !this.clickedIndices.has(idx)) {
                    this.addRing(idx, 0x2ecc71);
                }
            });
        } else {
            const step = this.sequenceSteps[this.currentStep];
            this.gridFaces.forEach((face, idx) => {
                if (this.matches(face, step) && !this.clickedIndices.has(idx)) {
                    this.addRing(idx, 0x2ecc71);
                }
            });
        }
        if (this.wrongIndex >= 0) {
            this.addRing(this.wrongIndex, 0xff0000);
        }
    }

    addRing(idx, color) {
        const c = this.containers[idx];
        if (!c) return;
        this.add.circle(c.x, c.y, 42, color, 0.25).setDepth(40);
        this.add.circle(c.x, c.y, 42).setStrokeStyle(3, color, 0.9).setDepth(40);
    }

    clearScene() {
        this.tweens.killAll();
        this.time.removeAllEvents();
        this.children.removeAll(true);
    }

    matches(face, criteria) {
        if (criteria.color && face.color !== criteria.color) return false;
        if (criteria.expression && face.expression !== criteria.expression) return false;
        return true;
    }

    pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
    cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

    shuffle(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
    }
}
