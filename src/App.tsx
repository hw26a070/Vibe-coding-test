/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { STAGES } from './data/stages';
import { Tile, PlayerHero, GameSettings } from './types';
import { 
  generateBoardTiles, 
  getTileExitDirection, 
  getOppositeDirection, 
  rotateConnections, 
  PATH_PATTERNS, 
  PathPattern 
} from './utils/boardGenerator';
import { soundEffects } from './utils/audio';

import { HeroDetails } from './components/HeroDetails';
import { GameBoard } from './components/GameBoard';
import { EnemiesTracker } from './components/EnemiesTracker';
import { StageSelector } from './components/StageSelector';

import { HelpCircle, Star, Sparkles, Lightbulb, RefreshCw, Layers, Swords } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Get random road tile connections out of the 7 archetypes for Hand replenishment
const getRandomPathPattern = (): PathPattern => {
  return PATH_PATTERNS[Math.floor(Math.random() * PATH_PATTERNS.length)];
};

export default function App() {
  // 1. Stage States
  const [currentStageId, setCurrentStageId] = useState<number>(1);
  const activeStage = useMemo(() => {
    return STAGES.find(s => s.id === currentStageId) || STAGES[0];
  }, [currentStageId]);

  // Persistent Completed Stages checklist
  const [completedStages, setCompletedStages] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('path_hero_completed');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Saving stage completions
  const markStageCompleted = (id: number) => {
    setCompletedStages(prev => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      localStorage.setItem('path_hero_completed', JSON.stringify(next));
      return next;
    });
  };

  // 2. Play Board grid and Hero state
  const [tiles, setTiles] = useState<Tile[]>([]);
  
  // Hand deck of 4 road panels
  const [handTiles, setHandTiles] = useState<PathPattern[]>([]);
  const [selectedHandIndex, setSelectedHandIndex] = useState<number>(0);

  // General Hero Details
  const [hero, setHero] = useState<PlayerHero>({
    power: 10,
    maxPower: 10,
    level: 1,
    weapon: 'ひのきの棒',
    shield: '布の服',
    accessory: 'なし',
    status: 'idle',
    position: 'start',
    subPosition: 'exiting',
    entryDirection: null,
    exitDirection: 'E',
    pathHistory: []
  });

  // Settings
  const [settings, setSettings] = useState<GameSettings>({
    isMuted: false,
    gameSpeed: 1.5
  });

  // Battle and exploration output logs
  const [battleLog, setBattleLog] = useState<string[]>([]);
  const [floatingTexts, setFloatingTexts] = useState<{ id: string; text: string; row: number; col: number; colorClass: string }[]>([]);

  // Tutorial toggle
  const [isFirstTutorialOpen, setIsFirstTutorialOpen] = useState<boolean>(true);

  // Initialize Board and Hand states for Active Stage
  const initializeStage = (stageId: number) => {
    const stg = STAGES.find(s => s.id === stageId) || STAGES[0];
    const generated = generateBoardTiles(stg);
    setTiles(generated);
    
    // Scramble Hand Deck of 4 road options
    const initialHand = Array.from({ length: 4 }, () => getRandomPathPattern());
    setHandTiles(initialHand);
    setSelectedHandIndex(0);

    // Clear logs and float alerts
    setBattleLog([
      `⚔️ 【${stg.name}】へ進入しました！`,
      `🛡️ 勇者がスタートに転送されました。戦力を集めて、すべての指名手配魔物を討伐せよ！`
    ]);
    setFloatingTexts([]);

    // Set Hero back to Castle Docked position
    setHero({
      power: stg.initialHeroPower,
      maxPower: stg.initialHeroPower,
      level: 1,
      weapon: 'ひのきの棒',
      shield: '布の服',
      accessory: 'なし',
      status: 'idle',
      position: 'start',
      subPosition: 'exiting',
      entryDirection: null,
      exitDirection: 'E',
      pathHistory: []
    });
  };

  // Trigger stage change
  useEffect(() => {
    initializeStage(currentStageId);
  }, [currentStageId]);

  // Audio Toggle
  const handleToggleMute = () => {
    const nextMuted = !settings.isMuted;
    setSettings(prev => ({ ...prev, isMuted: nextMuted }));
    soundEffects.setMuted(nextMuted);
  };

  // Walking speed toggle scalar
  const handleSpeedChange = (speed: number) => {
    setSettings(prev => ({ ...prev, gameSpeed: speed }));
  };

  // Floating micro annotations above tile
  const addFloatingText = (text: string, row: number, col: number, colorClass = 'text-amber-400 border-amber-300') => {
    const id = `${Date.now()}_${Math.random()}`;
    setFloatingTexts(prev => [...prev, { id, text, row, col, colorClass }]);
    setTimeout(() => {
      setFloatingTexts(prev => prev.filter(t => t.id !== id));
    }, 1200);
  };

  // Reset current walk run (teleports hero back to Castle with initial power and respawns defeated targets)
  const handleResetStage = () => {
    soundEffects.playSlide();
    
    // Set Hero stats back to start
    setHero({
      power: activeStage.initialHeroPower,
      maxPower: activeStage.initialHeroPower,
      level: 1,
      weapon: 'ひのきの棒',
      shield: '布の服',
      accessory: 'なし',
      status: 'idle',
      position: 'start',
      subPosition: 'exiting',
      entryDirection: null,
      exitDirection: 'E',
      pathHistory: []
    });

    // Reset visited status of ALL weapons and monsters so they are collectable/defeatable again
    setTiles(prev => prev.map(tile => ({ ...tile, specialtyVisited: false })));
    setBattleLog(prev => [
      `🔄 勇者が最初から（城門前）やり直します！`,
      `🔧 盤面に置いた道路の設置状況はそのまま引き継がれます！`
    ]);
  };

  // Start walking walk track action
  const handleStartWalking = () => {
    soundEffects.playSlide();
    setHero(prev => ({
      ...prev,
      status: 'walking',
      // If completed or defeated, restart position from castle
      position: prev.status === 'defeated' || prev.status === 'victory' ? 'start' : prev.position,
      subPosition: prev.position === 'start' ? 'exiting' : prev.subPosition,
      exitDirection: prev.position === 'start' ? 'E' : prev.exitDirection
    }));
    setBattleLog(prev => [...prev, `🏃 勇者が出撃！リアルタイム歩行を開始します...`]);
  };

  // Suspend walkthrough loop
  const handlePauseWalking = () => {
    soundEffects.playSlide();
    setHero(prev => ({ ...prev, status: 'idle' }));
    setBattleLog(prev => [...prev, `⏸️ 勇者の歩行を一時停止しました。`]);
  };

  // Place selected hand tile into specified empty slot Cell
  const handlePlaceTile = (gridIndex: number) => {
    if (tiles[gridIndex].type !== 'empty') return; // Must be empty slot

    const chosenPattern = handTiles[selectedHandIndex];
    if (!chosenPattern) return;

    soundEffects.playSlide();

    // Spawn new road tile
    const newRoadTile: Tile = {
      id: `tile_${currentStageId}_placed_${Date.now()}_${Math.random()}`,
      type: 'road',
      connections: [...chosenPattern.connections],
      specialty: 'none',
      specialtyVisited: false,
      specialtyValue: 0,
      originalIndex: gridIndex
    };

    setTiles(prev => {
      const next = [...prev];
      next[gridIndex] = newRoadTile;
      return next;
    });

    // Replenish used hand slot with a brand new random pattern
    setHandTiles(prev => {
      const next = [...prev];
      next[selectedHandIndex] = getRandomPathPattern();
      return next;
    });

    // Write to tracker logs
    const row = Math.floor(gridIndex / activeStage.gridSize);
    const col = gridIndex % activeStage.gridSize;
    addFloatingText("PLACED! 📥", row, col, "text-emerald-400 border-emerald-500 bg-obsidian-deep/90");
  };

  // Click standard placed tile to rotate its connections 90 degrees clockwise
  const handleRotateTile = (gridIndex: number) => {
    const tile = tiles[gridIndex];
    if (!tile || tile.type === 'empty' || tile.isStatic) return;

    // Do NOT let rotation happen if hero is standing on it!
    if (typeof hero.position === 'object') {
      const row = Math.floor(gridIndex / activeStage.gridSize);
      const col = gridIndex % activeStage.gridSize;
      if (hero.position.row === row && hero.position.col === col) {
        addFloatingText("ロック中🔒", row, col, "text-red-400 border-red-500 bg-red-950/25");
        soundEffects.playBlocked();
        return;
      }
    }

    soundEffects.playSlide();

    setTiles(prev => {
      const next = [...prev];
      next[gridIndex] = {
        ...next[gridIndex],
        connections: rotateConnections(next[gridIndex].connections)
      };
      return next;
    });

    const row = Math.floor(gridIndex / activeStage.gridSize);
    const col = gridIndex % activeStage.gridSize;
    addFloatingText("ROTATE 🔄", row, col, "text-gold-accent border-gold-accent bg-obsidian-deep/90");
  };

  // Remove specific placed standard road tile to free up space
  const handleRemoveTile = (gridIndex: number) => {
    const tile = tiles[gridIndex];
    if (!tile || tile.type === 'empty' || tile.isStatic) return;

    // Do NOT allow deletion if hero is standing on it!
    if (typeof hero.position === 'object') {
      const row = Math.floor(gridIndex / activeStage.gridSize);
      const col = gridIndex % activeStage.gridSize;
      if (hero.position.row === row && hero.position.col === col) {
        addFloatingText("ロック中🔒", row, col, "text-red-400 border-red-500 bg-red-950/25");
        soundEffects.playBlocked();
        return;
      }
    }

    soundEffects.playSlide();

    setTiles(prev => {
      const next = [...prev];
      next[gridIndex] = {
        id: `tile_${currentStageId}_empty_${gridIndex}`,
        type: 'empty',
        connections: [],
        specialty: 'none',
        specialtyVisited: false,
        specialtyValue: 0,
        originalIndex: gridIndex
      };
      return next;
    });

    const row = Math.floor(gridIndex / activeStage.gridSize);
    const col = gridIndex % activeStage.gridSize;
    addFloatingText("REMOVE 🧹", row, col, "text-red-400 border-red-500 bg-red-950/20");
  };

  // ---------------------------------------------------------
  // REAL-TIME ROAD WALK ANIMATION TICKER
  // ---------------------------------------------------------
  useEffect(() => {
    if (hero.status !== 'walking') return;

    const ms = 750 / settings.gameSpeed; 
    const timer = setInterval(() => {
      setHero(currentHero => {
        
        // 1. Initial transition from START Castle off-grid into (startRow, col:0)
        if (currentHero.position === 'start') {
          const nextRow = activeStage.startCastleRow;
          const nextCol = 0;
          const targetTileIdx = nextRow * activeStage.gridSize + nextCol;
          const targetTile = tiles[targetTileIdx];

          if (targetTile && targetTile.type !== 'empty' && targetTile.connections.includes('W')) {
            soundEffects.playStep();
            return {
              ...currentHero,
              position: { row: nextRow, col: nextCol },
              subPosition: 'entering',
              entryDirection: 'W',
              exitDirection: null,
              pathHistory: []
            };
          } else {
            // Door closed or missing
            soundEffects.playBlocked();
            setBattleLog(prev => [...prev, `⚠️ 城門の東(W)に接続されている道路がありません！`]);
            return { ...currentHero, status: 'blocked' };
          }
        }

        // 2. Continuous index stepping inside grid cells
        if (typeof currentHero.position === 'object') {
          const { row, col } = currentHero.position;
          const currentTileIdx = row * activeStage.gridSize + col;
          const currentTile = tiles[currentTileIdx];

          if (!currentTile || currentTile.type === 'empty') {
            soundEffects.playDefeat();
            setBattleLog(prev => [...prev, `⚠️ 【空中落下】道路のない隙間へ落下しました！`]);
            
            // Timeout alert trigger and reset
            setTimeout(() => {
              handleResetStage();
            }, 50);

            return {
              ...currentHero,
              status: 'defeated',
              position: 'start',
              subPosition: 'exiting',
              entryDirection: null,
              exitDirection: 'E'
            };
          }

          // Sub-position A: Just entered the tile -> trigger buff pick or monster battle calculation
          if (currentHero.subPosition === 'entering') {
            const entryD = currentHero.entryDirection;
            if (!entryD || !currentTile.connections.includes(entryD)) {
              soundEffects.playBlocked();
              setBattleLog(prev => [...prev, `⚠️ 道路形状が合っておらず進入不可能です！`]);
              return { ...currentHero, status: 'blocked' };
            }

            let updatedPower = currentHero.power;
            let updatedLevel = currentHero.level;
            let logMsg = '';
            let colorTheme = 'text-green-400 border-green-500 bg-zinc-950/80';

            if (currentTile.specialty !== 'none' && !currentTile.specialtyVisited) {
              const specVal = currentTile.specialtyValue;
              const specName = currentTile.specialtyName || '謎の秘宝';

              if (currentTile.specialty === 'enemy') {
                // Battle comparison logic!
                if (updatedPower >= specVal) {
                  // Win! Defeated the monster!
                  updatedPower += specVal;
                  updatedLevel += 1;
                  logMsg = `撃破! ⚔️ +${specVal}`;
                  colorTheme = 'text-emerald-400 border-emerald-300 bg-emerald-900/10 border-emerald-500/20';
                  soundEffects.playPowerUp();

                  // Write encounter win log
                  setBattleLog(prev => [
                    ...prev,
                    `💥 【戦闘勝利!】${specName} (POW: ${specVal}) と力比べ！ ⚔️${currentHero.power} ≧ ⚔️${specVal} で完全勝利！魔力を吸収して戦闘力が +${specVal} 上昇！（現在：⚔️${updatedPower}）`
                  ]);

                  // Mark this specific cell as visited
                  setTiles(prevBoard => {
                    const nextBoard = [...prevBoard];
                    nextBoard[currentTileIdx] = {
                      ...nextBoard[currentTileIdx],
                      specialtyVisited: true
                    };
                    
                    // Immediately check if all monster cells isStatic are now defeated
                    const remainingUndefeatedEnemies = nextBoard.filter(t => t.specialty === 'enemy' && !t.specialtyVisited).length;
                    if (remainingUndefeatedEnemies === 0) {
                      soundEffects.playVictory();
                      setBattleLog(p => [
                        ...p,
                        `🏆🏆🏆 【ステージクリア！！】 🏆🏆🏆`,
                        `盤面上の全指名手配魔物をすべて討伐完了しました！素晴らしい頭脳プレイです！`
                      ]);
                      markStageCompleted(currentStageId);
                      setHero(h => ({ ...h, status: 'victory' }));
                      setTimeout(() => {
                        alert(`🎉🎉 ステージクリア！！ 🎉🎉\n【${activeStage.name}】のすべてのモンスターを倒し、完全制覇を達成しました！`);
                      }, 200);
                    }

                    return nextBoard;
                  });

                  // Return center transition
                  return {
                    ...currentHero,
                    power: updatedPower,
                    level: updatedLevel,
                    subPosition: 'center'
                  };

                } else {
                  // Lost! Defeated by monster!
                  soundEffects.playDefeat();
                  setBattleLog(prev => [
                    ...prev,
                    `💀 【戦闘敗北...】${specName} (POW: ${specVal}) に遭遇！ ⚔️${currentHero.power} ＜ ⚔️${specVal} のため、数の勝負に勝てませんでした。`
                  ]);
                  
                  setTimeout(() => {
                    alert(`💀 魔物との力比べに敗れました！\n【${specName}】は戦闘力【${specVal}】の強敵です。先に鍛冶屋ハンマーや修行マスを通過して、戦闘力を高めてから挑戦しましょう！`);
                    handleResetStage();
                  }, 100);

                  return {
                    ...currentHero,
                    status: 'defeated',
                    position: 'start',
                    subPosition: 'exiting',
                    entryDirection: null,
                    exitDirection: 'E'
                  };
                }
              } else {
                // Additive Boost Weapons (Forge, Shop, Chest) or Multiplier (Dojo, Fountain)
                setTiles(prevBoard => {
                  const nextBoard = [...prevBoard];
                  nextBoard[currentTileIdx] = {
                    ...nextBoard[currentTileIdx],
                    specialtyVisited: true
                  };
                  return nextBoard;
                });

                if (currentTile.specialty === 'dojo' || currentTile.specialty === 'fountain') {
                  // Multipliers
                  updatedPower = Math.round(updatedPower * specVal);
                  updatedLevel += 1;
                  logMsg = `増幅! x${specVal}`;
                  colorTheme = 'text-cyan-400 border-cyan-300 bg-cyan-950/20 border-cyan-500/10';
                  soundEffects.playPowerUp();
                  setBattleLog(prev => [
                    ...prev,
                    `✨ 【能力増幅】${specName} を通過！戦闘力が ${specVal}倍 (x${specVal}) へ一気に膨れ上がりました！（現在：⚔️${updatedPower}）`
                  ]);
                } else {
                  // Additive
                  updatedPower += specVal;
                  updatedLevel += 1;
                  logMsg = `獲得! +${specVal}`;
                  colorTheme = 'text-yellow-400 border-yellow-300 bg-yellow-950/10 border-yellow-500/15';
                  soundEffects.playItem();
                  setBattleLog(prev => [
                    ...prev,
                    `🔨 【武器獲得】${specName} を通過！攻撃力を吸収して 戦闘力 +${specVal} アップ！（現在：⚔️${updatedPower}）`
                  ]);
                }

                addFloatingText(logMsg, row, col, colorTheme);
              }
            } else {
              // Plain physical step
              soundEffects.playStep();
            }

            return {
              ...currentHero,
              power: updatedPower,
              level: updatedLevel,
              subPosition: 'center'
            };
          }

          // Sub-position B: At center of currently stepped slot -> compute next target direction
          if (currentHero.subPosition === 'center') {
            const entryD = currentHero.entryDirection;
            const exitD = getTileExitDirection(currentTile, entryD!);

            if (exitD) {
              return {
                ...currentHero,
                subPosition: 'exiting',
                exitDirection: exitD
              };
            } else {
              soundEffects.playBlocked();
              setBattleLog(prev => [...prev, `⚠️ 行き止まりです！道の接続先（出入り口）が繋がっていません。`]);
              return { ...currentHero, status: 'blocked' };
            }
          }

          // Sub-position C: Leaving toward target exit Direction
          if (currentHero.subPosition === 'exiting') {
            const exitD = currentHero.exitDirection;
            if (!exitD) return currentHero;

            // Compute adjacent slots
            let nextRow = row;
            let nextCol = col;

            if (exitD === 'N') nextRow -= 1;
            if (exitD === 'S') nextRow += 1;
            if (exitD === 'E') nextCol += 1;
            if (exitD === 'W') nextCol -= 1;

            // Out of bounds check (walked off the grid edge)
            if (nextRow < 0 || nextRow >= activeStage.gridSize || nextCol < 0 || nextCol >= activeStage.gridSize) {
              soundEffects.playDefeat();
              setBattleLog(prev => [...prev, `⚠️ 【落下】道を踏み外し空中へ転落しました！`]);
              
              setTimeout(() => {
                handleResetStage();
              }, 50);

              return {
                ...currentHero,
                status: 'defeated',
                position: 'start',
                subPosition: 'exiting',
                entryDirection: null,
                exitDirection: 'E'
              };
            }

            // Link matching port check
            const nextTileIdx = nextRow * activeStage.gridSize + nextCol;
            const nextTile = tiles[nextTileIdx];
            const neededEntry = getOppositeDirection(exitD);

            if (nextTile && nextTile.type !== 'empty' && nextTile.connections.includes(neededEntry)) {
              return {
                ...currentHero,
                position: { row: nextRow, col: nextCol },
                subPosition: 'entering',
                entryDirection: neededEntry,
                exitDirection: null,
                pathHistory: [...currentHero.pathHistory, { row, col }]
              };
            } else {
              // Path disconnected ahead
              soundEffects.playBlocked();
              setBattleLog(prev => [...prev, `⚠️ 新しいマス(${nextRow}, ${nextCol})への道が繋がっていません！`]);
              return { ...currentHero, status: 'blocked' };
            }
          }
        }

        return currentHero;
      });
    }, ms);

    return () => clearInterval(timer);
  }, [hero.status, tiles, settings.gameSpeed, activeStage]);

  // Fast getter of active connection list of the selected hand tile
  const activeHandConnections = useMemo(() => {
    return handTiles[selectedHandIndex]?.connections || null;
  }, [handTiles, selectedHandIndex]);

  return (
    <div className="min-h-screen bg-obsidian-deep text-[#e0e0e0] flex flex-col font-sans select-none pb-12 animate-fade-in">
      
      {/* BRAND HEADER */}
      <header className="bg-obsidian-panel border-b border-obsidian-border py-4 px-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-gold-accent/5 rounded-full filter blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-gold-accent/5 rounded-full filter blur-2xl pointer-events-none" />

        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-gold-accent text-obsidian-deep text-[10px] font-bold px-2.5 py-0.5 rounded-sm tracking-widest uppercase shadow-md animate-pulse font-mono">
                ACTIVE PATH BUILDING
              </span>
              <span className="text-[10px] text-gold-muted font-mono tracking-widest uppercase">ASOBI-TAIZEN STYLE</span>
            </div>
            <h1 className="text-xl font-serif text-gold-accent mt-1 flex items-center gap-2.5 font-medium tracking-wide">
              <span>🏰 ロードガイド勇者</span>
              <span className="text-gold-muted text-xs font-normal font-sans">〜 パネル配置道繋ぎRPG 〜</span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsFirstTutorialOpen(true)}
              className="py-1.5 px-3 bg-obsidian-board hover:bg-obsidian-panel border border-obsidian-border text-[#e0e0e0] hover:text-gold-accent hover:border-gold-accent text-xs font-semibold flex items-center gap-1.5 transition-all duration-200 cursor-pointer"
            >
              <HelpCircle size={14} className="text-gold-accent" />
              <span>遊び方のコツ</span>
            </button>
            
            <button
              onClick={() => {
                const clearChoice = window.confirm("これまでのステージクリア記録をリセットして最初から挑戦しますか？");
                if (clearChoice) {
                  localStorage.removeItem('path_hero_completed');
                  setCompletedStages([]);
                  setCurrentStageId(1);
                  alert("記録が初期化されました。");
                }
              }}
              className="py-1.5 px-3 text-gold-muted/70 hover:text-red-400 rounded-sm text-xs transition-colors cursor-pointer"
              title="データを消去してリスタート"
            >
              データの初期化
            </button>
          </div>
        </div>
      </header>

      {/* CORE FRAMEWORK CONTAINER */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 mt-5 flex-1 flex flex-col gap-5">
        
        {/* INTERACTIVE GUIDE BANNER */}
        <AnimatePresence>
          {isFirstTutorialOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-obsidian-panel border border-obsidian-border border-l-4 border-gold-accent p-4 rounded-sm relative overflow-hidden text-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-xl shrink-0"
            >
              <div className="flex items-start gap-3">
                <div className="p-2 bg-gold-accent/10 text-gold-accent rounded-sm shrink-0 mt-0.5">
                  <Lightbulb size={18} />
                </div>
                <div>
                  <h4 className="font-serif font-semibold text-gold-accent text-xs sm:text-sm tracking-wider">
                    【遊び方】手札からパネルを置いて道を作り、勇者を導くパズルRPG！
                  </h4>
                  <p className="text-[#c0c0c8] text-xs leading-relaxed mt-1">
                    ① 下面の手札から使いたい形の<strong>「道パネル」</strong>を1つクリックして選びます。<br />
                    ② 空いている<strong>スカスカの暗黒マス</strong>をクリックすると、手札のパネルがそこに嵌め込まれ、手札がランダム補充されます。<br />
                    ③ 自分が置いた道パネルは<strong>クリックすることで90度回転</strong>、またはホバーで出てくるゴミ箱ボタンで<strong>撤去</strong>できます。<br />
                    ④ 「勇者を出発させる」ボタンを押すと、勇者が城から歩き始めます。鍛冶屋等で戦力を溜め、<strong>すべての魔物を撃破</strong>すればクリア！
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsFirstTutorialOpen(false)}
                className="py-1.5 px-3 bg-obsidian-board hover:bg-obsidian-panel text-[#e0e0e0] hover:text-gold-accent hover:border-gold-accent border border-obsidian-border text-xs font-bold rounded-sm shrink-0 transition-colors cursor-pointer"
              >
                了解、閉じる
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* STAGES CHANGER */}
        <StageSelector
          stages={STAGES}
          currentStageId={currentStageId}
          completedStages={completedStages}
          onSelectStage={(id) => {
            setCurrentStageId(id);
          }}
        />

        {/* DOUBLE-COLUMN GRID STAGE */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          
          {/* Left Block: Hero Actions, Interactive Grid and Tile Hand deck */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            
            {/* Real-time stats display panel */}
            <HeroDetails
              hero={hero}
              settings={settings}
              onToggleMute={handleToggleMute}
              onSpeedChange={handleSpeedChange}
              onResetHero={handleResetStage}
              onStartWalking={handleStartWalking}
              onPauseWalking={handlePauseWalking}
            />

            {/* Path Grid Canvas */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center px-2">
                <h3 className="text-xs font-bold text-gold-muted flex items-center gap-1.5 h-6 font-serif">
                  <Layers size={13} className="text-gold-accent animate-pulse" />
                  <span>【{activeStage.name}】グリッドサイズ: {activeStage.gridSize}×{activeStage.gridSize}</span>
                </h3>
                <span className="text-[8px] text-gold-accent bg-obsidian-panel px-2 py-0.5 border border-obsidian-border rounded-sm font-semibold tracking-wider font-mono">
                  MAP BUILDER
                </span>
              </div>

              <GameBoard
                tiles={tiles}
                gridSize={activeStage.gridSize}
                hero={hero}
                startCastleRow={activeStage.startCastleRow}
                onPlaceTile={handlePlaceTile}
                onRotateTile={handleRotateTile}
                onRemoveTile={handleRemoveTile}
                floatingTexts={floatingTexts}
                activeHandTileConnections={activeHandConnections}
              />
            </div>

            {/* HAND OF ROAD TILES DECK */}
            <div id="path-pieces-hand" className="bg-obsidian-panel border border-obsidian-border rounded-sm p-4 text-[#e0e0e0] flex flex-col gap-3 shadow-xl">
              <div className="flex justify-between items-center border-b border-obsidian-border pb-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] bg-gold-accent text-obsidian-deep px-2 py-0.5 rounded-sm font-extrabold tracking-wider uppercase font-mono">HAND</span>
                  <h3 className="font-serif font-semibold text-xs text-gold-accent">手札の道パネル (クリックして選択 / 再クリックして手札内で回転 🔄)</h3>
                </div>
                <span className="text-[8px] text-gold-muted/50 font-mono">デッキ: 4パターン保持</span>
              </div>

              <div className="grid grid-cols-4 gap-2.5">
                {handTiles.map((pattern, idx) => {
                  const isSelected = selectedHandIndex === idx;
                  
                  return (
                    <motion.div
                      key={`hand-${idx}-${pattern.id}-${currentStageId}`}
                      onClick={() => {
                        if (isSelected) {
                          // Rotate card connections within our hand immediately!
                          setHandTiles(prev => {
                            const next = [...prev];
                            next[idx] = {
                              ...next[idx],
                              connections: rotateConnections(next[idx].connections),
                              label: next[idx].label.includes('🔄') ? next[idx].label : `${next[idx].label} 🔄`
                            };
                            return next;
                          });
                          soundEffects.playSlide();
                        } else {
                          setSelectedHandIndex(idx);
                          soundEffects.playStep();
                        }
                      }}
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      className={`relative p-2.5 rounded-sm border cursor-pointer flex flex-col items-center justify-between text-center transition-all bg-obsidian-deep min-h-[105px] ${
                        isSelected 
                          ? 'border-gold-accent ring-1 ring-gold-accent/40 bg-gradient-to-br from-[#2a2211] to-[#16130d] shadow-md shadow-gold-accent/5' 
                          : 'border-obsidian-border/80 hover:border-gold-accent/30 hover:bg-obsidian-panel/30'
                      }`}
                    >
                      {/* Miniature SVG Representation */}
                      <div className="relative w-11 h-11 border border-obsidian-border/20 rounded bg-[#0f1115] overflow-hidden">
                        <svg className="absolute inset-0 w-full h-full pointer-events-none animate-fade-in" viewBox="0 0 100 100">
                          {pattern.connections.map((dir, sIdx) => {
                            let pathD = '';
                            if (dir === 'N') pathD = 'M 50,0 L 50,50';
                            if (dir === 'S') pathD = 'M 50,50 L 50,100';
                            if (dir === 'E') pathD = 'M 50,50 L 100,50';
                            if (dir === 'W') pathD = 'M 0,50 L 50,50';
                            return (
                              <path
                                key={`mini-${dir}-${sIdx}`}
                                d={pathD}
                                stroke={isSelected ? "#d4af37" : "#5a5a62"}
                                strokeWidth="16"
                                strokeLinecap="round"
                              />
                            );
                          })}
                          {pattern.connections.map((dir, sIdx) => {
                            let pathD = '';
                            if (dir === 'N') pathD = 'M 50,0 L 50,50';
                            if (dir === 'S') pathD = 'M 50,50 L 50,100';
                            if (dir === 'E') pathD = 'M 50,50 L 100,50';
                            if (dir === 'W') pathD = 'M 0,50 L 50,50';
                            return (
                              <path
                                key={`mini-p-${dir}-${sIdx}`}
                                d={pathD}
                                stroke={isSelected ? "#f9e397" : "#a1a1aa"}
                                strokeWidth="8"
                                strokeLinecap="round"
                              />
                            );
                          })}
                          {pattern.connections.length > 0 && (
                            <circle cx="50" cy="50" r="7" fill={isSelected ? "#d4af37" : "#2d2d35"} />
                          )}
                        </svg>
                      </div>

                      <span className="text-[10px] font-sans font-medium text-gray-300 tracking-tighter truncate w-full mt-1.5 leading-tight">
                        {pattern.label}
                      </span>

                      {isSelected && (
                        <span className="absolute -top-1.5 -right-1 text-[7px] text-gold-accent font-serif bg-[#1a1712] px-1 py-0.5 rounded-sm border border-gold-accent/40 font-bold uppercase tracking-widest">
                          選択中
                        </span>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Right Block: Active Monsters Target checklist & Battle Terminal Logs */}
          <div className="lg:col-span-5 flex flex-col">
            <EnemiesTracker
              hero={hero}
              tiles={tiles}
              battleLog={battleLog}
            />
          </div>

        </div>

      </main>

      {/* FOOTER GENERAL INFO */}
      <footer className="max-w-7xl mx-auto px-6 mt-12 border-t border-obsidian-border pt-6 text-center text-[10px] text-gold-muted/40 font-serif tracking-widest uppercase">
        <div>Road Guide Hero — Active Grid Track Builder & Combat Comparison RPG</div>
        <div className="mt-1 text-xs text-[#52525a] font-sans normal-case font-light">
          © Google AI Studio workspace design. Pure synthesizer sounds embedded. No telemetry indicators.
        </div>
      </footer>

    </div>
  );
}
