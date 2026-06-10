/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { Tile, PlayerHero, Direction } from '../types';
import { rotateConnections, getTileExitDirection, getOppositeDirection } from '../utils/boardGenerator';
import { Castle, Flame, Sword, Sparkles, ShoppingBag, ShieldCheck, Trophy, HelpCircle, RotateCw, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface GameBoardProps {
  tiles: Tile[];
  gridSize: number;
  hero: PlayerHero;
  startCastleRow: number;
  onPlaceTile: (index: number) => void;
  onRotateTile: (index: number) => void;
  onRemoveTile: (index: number) => void;
  floatingTexts: { id: string; text: string; row: number; col: number; colorClass: string }[];
  activeHandTileConnections: Direction[] | null;
}

/// Specialty tile custom themes
const specialtyColors: Record<Tile['specialty'], { bg: string; border: string; text: string; icon: any }> = {
  none: { bg: 'bg-obsidian-board/80', border: 'border-obsidian-border', text: 'text-gold-muted/40', icon: null },
  forge: { bg: 'bg-[#3b1e10]/80', border: 'border-amber-800/40', text: 'text-amber-500', icon: Sword },
  shop: { bg: 'bg-[#101e3b]/80', border: 'border-blue-800/40', text: 'text-blue-400', icon: ShoppingBag },
  chest: { bg: 'bg-[#3b3210]/80', border: 'border-yellow-700/40', text: 'text-yellow-500', icon: Sparkles },
  dojo: { bg: 'bg-[#103b22]/80', border: 'border-emerald-800/40', text: 'text-emerald-400', icon: Flame },
  enemy: { bg: 'bg-[#3a0c10]/80 border-2', border: 'border-red-600/50 animate-pulse', text: 'text-rose-500', icon: ShieldCheck },
  fountain: { bg: 'bg-[#0f343a]/80', border: 'border-cyan-800/40', text: 'text-cyan-400', icon: Sparkles },
};

export const GameBoard: React.FC<GameBoardProps> = ({
  tiles,
  gridSize,
  hero,
  startCastleRow,
  onPlaceTile,
  onRotateTile,
  onRemoveTile,
  floatingTexts,
  activeHandTileConnections
}) => {
  // Sizing dictionary to fit beautifully on both small and large screens
  const sizeConfig = useMemo(() => {
    switch (gridSize) {
      case 3:
        return {
          tileClass: 'w-24 h-24 sm:w-28 sm:h-28 text-sm',
          gridWidthClass: 'grid-cols-3 w-[288px] sm:w-[336px]',
          rawTileWidth: window.innerWidth < 640 ? 96 : 112,
        };
      case 4:
        return {
          tileClass: 'w-18 h-18 sm:w-22 sm:h-22 text-xs',
          gridWidthClass: 'grid-cols-4 w-[288px] sm:w-[352px]',
          rawTileWidth: window.innerWidth < 640 ? 72 : 88,
        };
      case 5:
        return {
          tileClass: 'w-14 h-14 sm:w-18 sm:h-18 text-[11px]',
          gridWidthClass: 'grid-cols-5 w-[280px] sm:w-[360px]',
          rawTileWidth: window.innerWidth < 640 ? 56 : 72,
        };
      case 6:
      default:
        return {
          tileClass: 'w-12 h-12 sm:w-16 sm:h-16 text-[10px]',
          gridWidthClass: 'grid-cols-6 w-[288px] sm:w-[384px]',
          rawTileWidth: window.innerWidth < 640 ? 48 : 64,
        };
    }
  }, [gridSize]);

  const tileWidth = sizeConfig.rawTileWidth;

  // Draws SVG road based on connections direction list
  const renderRoadPath = (connections: Direction[], isCurrentlyOnHeroPath: boolean, opacityClass = "opacity-100") => {
    const strokeColor = isCurrentlyOnHeroPath ? '#d4af37' : '#2b2c34'; // glowing gold vs silent charcoal
    const innerColor = isCurrentlyOnHeroPath ? '#f9e397' : '#4e4e58';  // bright gold inner vs muted silver
    
    return (
      <svg className={`absolute inset-0 w-full h-full pointer-events-none transition-opacity duration-300 ${opacityClass}`} viewBox="0 0 100 100">
        {/* Outer dark road bed */}
        {connections.map((dir, idx) => {
          let pathD = '';
          if (dir === 'N') pathD = 'M 50,0 L 50,50';
          if (dir === 'S') pathD = 'M 50,50 L 50,100';
          if (dir === 'E') pathD = 'M 50,50 L 100,50';
          if (dir === 'W') pathD = 'M 0,50 L 50,50';
          return (
            <path
              key={`road-bed-${dir}-${idx}`}
              d={pathD}
              stroke="#0f1115"
              strokeWidth="20"
              strokeLinecap="round"
            />
          );
        })}

        {/* Main Paving */}
        {connections.map((dir, idx) => {
          let pathD = '';
          if (dir === 'N') pathD = 'M 50,0 L 50,50';
          if (dir === 'S') pathD = 'M 50,50 L 50,100';
          if (dir === 'E') pathD = 'M 50,50 L 100,50';
          if (dir === 'W') pathD = 'M 0,50 L 50,50';
          return (
            <path
              key={`road-pave-${dir}-${idx}`}
              d={pathD}
              stroke={strokeColor}
              strokeWidth="12"
              strokeLinecap="round"
              className={isCurrentlyOnHeroPath ? 'animate-[pulse_1.5s_infinite]' : ''}
            />
          );
        })}

        {/* Dash lines */}
        {connections.map((dir, idx) => {
          let pathD = '';
          if (dir === 'N') pathD = 'M 50,0 L 50,50';
          if (dir === 'S') pathD = 'M 50,50 L 50,100';
          if (dir === 'E') pathD = 'M 50,50 L 100,50';
          if (dir === 'W') pathD = 'M 0,50 L 50,50';
          return (
            <path
              key={`road-center-${dir}-${idx}`}
              d={pathD}
              stroke={innerColor}
              strokeWidth="2.0"
              strokeDasharray="4,3"
              strokeLinecap="round"
            />
          );
        })}
        
        {/* Hub cap */}
        {connections.length > 0 && (
          <circle cx="50" cy="50" r="9" fill={isCurrentlyOnHeroPath ? '#d4af37' : '#1c1f26'} stroke="#0f1115" strokeWidth="2" />
        )}
      </svg>
    );
  };

  // 予測された未来のルートを一括計算
  const predictedPath = useMemo(() => {
    const path: { row: number; col: number; entryDirection: Direction; exitDirection: Direction }[] = [];
    const visited = new Set<string>();

    let activeRow = 0;
    let activeCol = 0;
    let activeEnter: Direction | null = null;

    if (hero.position === 'start') {
      activeRow = startCastleRow;
      activeCol = 0;
      activeEnter = 'W';
    } else if (typeof hero.position === 'object') {
      activeRow = hero.position.row;
      activeCol = hero.position.col;
      activeEnter = hero.entryDirection;
    } else {
      return [];
    }

    let steps = 0;
    const maxSteps = gridSize * gridSize * 3;

    while (steps < maxSteps && activeEnter) {
      const tileIndex = activeRow * gridSize + activeCol;
      const tile = tiles[tileIndex];
      if (!tile || tile.type === 'empty') break;

      const key = `${activeRow},${activeCol}`;
      if (visited.has(key)) {
        break; // ループを検知したら終了
      }
      visited.add(key);

      const exitD = getTileExitDirection(tile, activeEnter);
      if (!exitD) break;

      path.push({
        row: activeRow,
        col: activeCol,
        entryDirection: activeEnter,
        exitDirection: exitD
      });

      // 次のセルへ
      let nextRow = activeRow;
      let nextCol = activeCol;
      if (exitD === 'N') nextRow -= 1;
      if (exitD === 'S') nextRow += 1;
      if (exitD === 'E') nextCol += 1;
      if (exitD === 'W') nextCol -= 1;

      if (nextRow < 0 || nextRow >= gridSize || nextCol < 0 || nextCol >= gridSize) {
        break;
      }

      const nextTileIdx = nextRow * gridSize + nextCol;
      const nextTile = tiles[nextTileIdx];
      const neededEntry = getOppositeDirection(exitD);

      if (nextTile && nextTile.type !== 'empty' && nextTile.connections.includes(neededEntry)) {
        activeRow = nextRow;
        activeCol = nextCol;
        activeEnter = neededEntry;
      } else {
        break;
      }

      steps++;
    }

    return path;
  }, [tiles, gridSize, hero.position, hero.entryDirection, startCastleRow]);



  const isHeroOccupying = (row: number, col: number) => {
    if (typeof hero.position === 'string') return false;
    return hero.position.row === row && hero.position.col === col;
  };

  const isTileInPathHistory = (row: number, col: number) => {
    return hero.pathHistory.some(p => p.row === row && p.col === col);
  };

  // Compute exact avatar pixel offsets on top of the grid
  const heroPixels = useMemo(() => {
    const W = tileWidth;
    const gap = 6;
    const pl = W * 0.75 + 24; // Dynamic padding-left for castle space
    const pt = 10;            // Padding-top of 10px in sliding-grid-wrap

    let x = 0;
    let y = 0;

    if (hero.position === 'start') {
      const castleWidth = W * 0.75;
      const castleLeft = 12;
      x = castleLeft + castleWidth / 2;
      y = pt + startCastleRow * (W + gap) + W / 2;
    } else if (hero.position === 'goal') {
      // Offset past the right of the grid
      x = pl + gridSize * (W + gap) - gap + W / 2;
      y = pt + startCastleRow * (W + gap) + W / 2;
    } else {
      const { row, col } = hero.position;
      const x0 = pl + col * (W + gap);
      const y0 = pt + row * (W + gap);
      
      const enterD = hero.entryDirection;
      const exitD = hero.exitDirection;

      if (hero.subPosition === 'entering' && enterD) {
        let dx = 0.5;
        let dy = 0.5;
        if (enterD === 'N') { dx = 0.5; dy = 0.15; }
        if (enterD === 'S') { dx = 0.5; dy = 0.85; }
        if (enterD === 'E') { dx = 0.85; dy = 0.5; }
        if (enterD === 'W') { dx = 0.15; dy = 0.5; }
        x = x0 + dx * W;
        y = y0 + dy * W;
      } else if (hero.subPosition === 'exiting' && exitD) {
        let dx = 0.5;
        let dy = 0.5;
        if (exitD === 'N') { dx = 0.5; dy = 0.15; }
        if (exitD === 'S') { dx = 0.5; dy = 0.85; }
        if (exitD === 'E') { dx = 0.85; dy = 0.5; }
        if (exitD === 'W') { dx = 0.15; dy = 0.5; }
        x = x0 + dx * W;
        y = y0 + dy * W;
      } else {
        x = x0 + 0.5 * W;
        y = y0 + 0.5 * W;
      }
    }

    return { x, y };
  }, [hero.position, hero.subPosition, hero.entryDirection, hero.exitDirection, tileWidth, gridSize, startCastleRow]);

  return (
    <div id="game-board-container" className="flex flex-col items-center justify-center p-2 bg-obsidian-deep border border-obsidian-border rounded-sm shadow-2xl select-none py-6 min-h-[420px]">
      <style>{`
        @keyframes pathDashAnim {
          to {
            stroke-dashoffset: -20;
          }
        }
        .animate-path-dash {
          stroke-dasharray: 8, 5;
          animation: pathDashAnim 1s linear infinite !important;
        }
      `}</style>
      
      <div className="text-[10px] text-gold-muted/50 mb-4 tracking-wider max-w-sm text-center leading-relaxed">
        👆 <span className="text-gold-accent font-semibold">空きマス</span>をクリックで手札のパネルを嵌め込みます
        <br />
        🔄 <span className="text-gold-accent font-semibold">自分が置いた道パネル</span>をクリックで90度回転できます
      </div>

      <div 
        className="relative flex items-center justify-center select-none"
      >
        
        {/* ACTIVE GRID CANVAS */}
        <div 
          id="sliding-grid-wrap"
          className="relative border border-obsidian-border bg-[#111317] p-2.5 pr-4 shadow-2xl rounded-sm"
          style={{ paddingLeft: `${tileWidth * 0.75 + 24}px` }}
        >
          
          {/* DOCKED START CASTLE */}
          <div 
            className="absolute flex flex-col items-center justify-center text-center z-10 animate-fade-in"
            style={{
              left: `12px`,
              top: `${10 + startCastleRow * (tileWidth + 6) + (tileWidth - tileWidth * 0.75) / 2}px`,
              width: `${tileWidth * 0.75}px`,
              height: `${tileWidth * 0.75}px`
            }}
          >
            <div className={`p-2 rounded-sm flex items-center justify-center border transition-all ${
              hero.position === 'start' 
                ? 'bg-gold-accent text-obsidian-deep border-gold-accent animate-pulse shadow-md shadow-gold-accent/20' 
                : 'bg-obsidian-panel text-gold-muted border-obsidian-border'
            }`}>
              <Castle size={Math.max(16, tileWidth / 3.4)} />
            </div>
            <span className="text-[9px] text-gold-muted mt-1 font-serif tracking-wider whitespace-nowrap">START 城</span>
            
            <svg 
              className="absolute pointer-events-none" 
              style={{ 
                left: `${tileWidth * 0.75}px`, 
                width: `${24}px`, 
                height: `${8}px`,
                top: '50%',
                transform: 'translateY(-50%)'
              }}
            >
              <line 
                x1="0" 
                y1="50%" 
                x2="100%" 
                y2="50%" 
                stroke={hero.position === 'start' || hero.pathHistory.length > 0 ? '#d4af37' : '#2d2d35'} 
                strokeWidth="4" 
              />
            </svg>
          </div>
          <div className={`grid ${sizeConfig.gridWidthClass} gap-1.5`}>
            {tiles.map((tile, index) => {
              const row = Math.floor(index / gridSize);
              const col = index % gridSize;
              
              const isHeroHere = isHeroOccupying(row, col);
              const isVisited = tile.specialtyVisited;
              const hasPassed = isTileInPathHistory(row, col);
              const spec = specialtyColors[tile.specialty];

              // Handle empty placement preview slots
              if (tile.type === 'empty') {
                return (
                  <motion.div
                    key={`empty-${index}`}
                    onClick={() => onPlaceTile(index)}
                    whileHover={{ scale: 1.02, backgroundColor: 'rgba(212, 175, 55, 0.05)' }}
                    whileTap={{ scale: 0.98 }}
                    className={`${sizeConfig.tileClass} relative bg-[#0e0f12] border border-dashed border-obsidian-border/25 rounded-sm transition-all cursor-pointer flex items-center justify-center group`}
                  >
                    {/* Ghost preview of selected hand tile if any */}
                    {activeHandTileConnections && (
                      <div className="absolute inset-0 opacity-0 group-hover:opacity-30 transition-opacity duration-200">
                        {renderRoadPath(activeHandTileConnections, false, "opacity-100")}
                      </div>
                    )}
                    
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity text-[8px] text-gold-accent/70 font-mono tracking-widest bg-obsidian-deep/90 px-1.5 py-0.5 rounded-sm border border-gold-accent/15">
                      PLACE 📥
                    </span>

                    <div className="absolute bottom-0.5 right-1 text-[7px] font-mono text-gold-muted/10">
                      {row},{col}
                    </div>
                  </motion.div>
                );
              }

              // Standard static or editable tile node
              return (
                <motion.div
                  key={tile.id}
                  id={`tile-index-${index}`}
                  className={`${sizeConfig.tileClass} relative rounded-sm bg-obsidian-board overflow-hidden flex flex-col items-center justify-center border shadow-md transition-shadow select-none group ${
                    tile.isStatic
                      ? 'border-obsidian-border'
                      : 'border-gold-accent/40'
                  } ${isHeroHere ? 'shadow-lg shadow-gold-accent/5 ring-1 ring-gold-accent/40' : ''}`}
                >
                  {/* Grid background mesh */}
                  <div className="absolute inset-0 bg-[radial-gradient(#1e2025_1px,transparent_1px)] [background-size:12px_12px] opacity-35 pointer-events-none" />

                  {/* Draw the connected paths */}
                  {renderRoadPath(tile.connections, isHeroHere || hasPassed)}

                  {/* Specialty Weapons or Monsters displayed on top */}
                  {tile.specialty !== 'none' && (
                    <div 
                      className={`relative z-10 flex flex-col items-center p-1 rounded-sm border shadow-md backdrop-blur-sm scale-90 sm:scale-100 ${spec.bg} ${spec.border} ${isVisited ? 'opacity-30 saturate-30' : ''}`}
                    >
                      {spec.icon && (
                        <spec.icon size={gridSize >= 5 ? 12 : 15} className={`${spec.text} mb-0.5`} />
                      )}
                      
                      <span className="text-[8px] font-mono font-bold text-gray-200 tracking-tight whitespace-nowrap leading-none">
                        {tile.specialty === 'enemy' ? (
                          <span className="text-[#ff6b6b] font-serif">⚔️ {tile.specialtyValue}</span>
                        ) : tile.specialty === 'dojo' || tile.specialty === 'fountain' ? (
                          `x${tile.specialtyValue}`
                        ) : (
                          `+${tile.specialtyValue}`
                        )}
                      </span>
                    </div>
                  )}

                  {/* Tile controls for placed roads (NOT static ones, and hero is not currently on it) */}
                  {!tile.isStatic && !isHeroHere && (
                    <div className="absolute inset-0 bg-obsidian-deep/90 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 transition-opacity z-20">
                      {/* Rotate Option */}
                      <button
                        title="90度回転"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRotateTile(index);
                        }}
                        className="p-1 rounded bg-obsidian-board border border-gold-accent/20 text-gold-accent hover:bg-gold-accent hover:text-obsidian-deep transition-all"
                      >
                        <RotateCw size={11} />
                      </button>

                      {/* Trash/Remove Option */}
                      <button
                        title="撤去する"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveTile(index);
                        }}
                        className="p-1 rounded bg-obsidian-board border border-red-500/20 text-red-400 hover:bg-red-500 hover:text-white transition-all"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  )}

                  {/* Static Preset tag */}
                  {tile.isStatic && (
                    <div className="absolute top-0.5 left-1 text-[7px] text-rose-500/60 font-serif font-bold tracking-tighter">
                      FIXED
                    </div>
                  )}

                  {/* Coordinate labels */}
                  <div className="absolute bottom-0.5 right-1 pointer-events-none text-[8px] font-mono text-gold-muted/15">
                    {row},{col}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* DYNAMIC FIGHT/BUFF FLOATING POPUPS */}
          <AnimatePresence>
            {floatingTexts.map((f) => {
              const topVal = 10 + f.row * (tileWidth + 6) + tileWidth / 6;
              const leftVal = (tileWidth * 0.75 + 24) + f.col * (tileWidth + 6) + tileWidth / 8;
              return (
                <motion.div
                  key={f.id}
                  initial={{ opacity: 0, y: 15, scale: 0.8 }}
                  animate={{ opacity: 1, y: -25, scale: 1.1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.2, ease: "easeOut" }}
                  className={`absolute z-30 font-serif font-semibold text-[10px] sm:text-xs tracking-wider bg-obsidian-panel/95 px-2.5 py-1.5 rounded-sm border border-gold-accent/10 text-center shadow-lg ${f.colorClass}`}
                  style={{
                    top: `${topVal}px`,
                    left: `${leftVal}px`,
                  }}
                >
                  {f.text}
                </motion.div>
              );
            })}
          </AnimatePresence>

          {/* REALTIME WALKING AVATAR */}
          <motion.div
            id="hero-piece-avatar"
            className="absolute pointer-events-none z-20"
            animate={{
              x: heroPixels.x - (tileWidth * 0.45) / 2,
              y: heroPixels.y - (tileWidth * 0.45) / 2
            }}
            transition={{
              type: "spring",
              stiffness: 130,
              damping: 14
            }}
            style={{
              width: `${tileWidth * 0.45}px`,
              height: `${tileWidth * 0.45}px`,
              top: 0,
              left: 0
            }}
          >
            <div className={`relative w-full h-full rounded-full flex items-center justify-center border transition-transform duration-300 shadow-xl ${
              hero.status === 'blocked' 
                ? 'bg-[#3f200c] border-gold-accent scale-105' 
                : hero.status === 'defeated'
                ? 'bg-rose-950/90 border-red-500 scale-100'
                : hero.status === 'victory'
                ? 'bg-gradient-to-tr from-emerald-500 to-teal-400 border-white text-emerald-950 scale-110'
                : 'bg-gradient-to-tr from-gold-accent to-yellow-300 border-[#ffffff] text-obsidian-deep'
            }`}>
              <span className="text-sm">🛡️</span>

              {/* Sweat drop popup */}
              {hero.status === 'blocked' && (
                <div className="absolute -top-7 px-2 py-0.5 rounded-sm bg-obsidian-panel border border-gold-accent text-gold-accent font-serif font-semibold text-[9px] flex items-center gap-0.5 animate-bounce shadow-md">
                  <HelpCircle size={8} className="text-gold-accent animate-pulse" />
                  <span>道が？</span>
                </div>
              )}

              {/* Sparkle if walking */}
              {hero.status === 'walking' && (
                <span className="absolute -bottom-1 -right-1 flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gold-accent opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-gold-accent"></span>
                </span>
              )}
            </div>

            {/* Float Power HUD */}
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-obsidian-deep/95 border border-gold-accent/20 rounded-sm px-1.5 py-0.5 text-center shadow whitespace-nowrap">
              <span className="text-[8px] font-serif font-bold text-gold-accent">⚔️{hero.power}</span>
            </div>
          </motion.div>
        </div>

      </div>
    </div>
  );
};
