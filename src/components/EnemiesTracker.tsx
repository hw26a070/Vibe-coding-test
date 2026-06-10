/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { PlayerHero, Tile } from '../types';
import { Swords, CheckCircle2, ShieldAlert, Sparkles, HelpCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface EnemiesTrackerProps {
  hero: PlayerHero;
  tiles: Tile[];
  battleLog: string[];
}

// Map specialty names or enemy types to custom emojis
export const getMonsterEmoji = (name: string): string => {
  const lowercase = name.toLowerCase();
  if (lowercase.includes('slime') || lowercase.includes('スライム')) return '🟢';
  if (lowercase.includes('goblin') || lowercase.includes('ゴブリン')) return '👺';
  if (lowercase.includes('skeleton') || lowercase.includes('骸骨')) return '💀';
  if (lowercase.includes('orc') || lowercase.includes('オーク')) return '🐗';
  if (lowercase.includes('golem') || lowercase.includes('ゴーレム')) return '🗿';
  if (lowercase.includes('knight') || lowercase.includes('騎士')) return '🛡️';
  if (lowercase.includes('apostle') || lowercase.includes('アポストル')) return '😈';
  if (lowercase.includes('lucifer') || lowercase.includes('魔王')) return '👑';
  return '👾';
};

export const EnemiesTracker: React.FC<EnemiesTrackerProps> = ({
  hero,
  tiles,
  battleLog
}) => {
  // Extract all enemy tiles currently instantiated on the board
  const enemyTiles = tiles
    .filter(t => t.specialty === 'enemy')
    .map(t => ({
      id: t.id,
      name: t.specialtyName || '悪名高き魔物',
      power: t.specialtyValue,
      defeated: t.specialtyVisited,
      row: Math.floor(t.originalIndex / Math.sqrt(tiles.length)),
      col: t.originalIndex % Math.sqrt(tiles.length)
    }))
    .sort((a, b) => a.power - b.power);

  const totalEnemiesCount = enemyTiles.length;
  const defeatedCount = enemyTiles.filter(e => e.defeated).length;
  const allClear = totalEnemiesCount > 0 && defeatedCount === totalEnemiesCount;

  return (
    <div id="enemies-tracker-panel" className="bg-obsidian-panel border border-obsidian-border rounded-sm p-4 text-[#e0e0e0] flex flex-col h-full shadow-2xl min-h-[500px] animate-fade-in">
      
      {/* Title Header */}
      <div className="border-b border-obsidian-border pb-3 mb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <div>
          <span className="text-[9px] text-gold-accent font-mono tracking-widest uppercase block">🛡️ BATTLE TARGETS LIST</span>
          <h2 className="text-base font-serif font-semibold text-rose-400 flex items-center gap-2">
            <Swords size={18} className="text-rose-400 animate-pulse" />
            <span>盤面の指名手配モンスター</span>
          </h2>
        </div>
        
        {/* Progress Badge */}
        <div className="text-[10px] bg-obsidian-deep text-gold-accent px-3 py-1 rounded-sm border border-gold-accent/20 font-bold font-serif tracking-wider">
          撃破状況: {defeatedCount} / {totalEnemiesCount}
        </div>
      </div>

      {/* Target Objectives Section */}
      <div className="flex-1 flex flex-col gap-2.5 bg-obsidian-deep/85 p-3 rounded-sm border border-obsidian-border/50 shadow-inner overflow-y-auto mb-4 min-h-[220px]">
        <div className="text-[9px] text-[#c0c0c8] mb-1 font-semibold tracking-wider font-mono">
          ⚔️ ターゲットを倒すには【勇者の戦力 ≧ 魔物の戦闘力】が必要です。
        </div>

        {enemyTiles.length === 0 ? (
          <div className="text-gold-muted/40 italic text-center py-10 text-[11px]">モンスター情報を読み込み中...</div>
        ) : (
          enemyTiles.map((enemy, idx) => {
            const isDefeated = enemy.defeated;
            const canDefeat = hero.power >= enemy.power;
            
            let cardBg = "bg-obsidian-board/40 border-obsidian-border";
            let powerBadgeColor = "bg-obsidian-deep text-gold-muted";
            
            if (isDefeated) {
              cardBg = "bg-emerald-950/10 border-emerald-950/40 opacity-55 line-through decoration-[#4e9f50]";
              powerBadgeColor = "bg-[#133020] text-emerald-300";
            } else if (!canDefeat) {
              cardBg = "bg-rose-950/5 border-red-950/30 ring-1 ring-red-950/10";
              powerBadgeColor = "bg-[#301313] text-red-400 border border-red-900/40";
            } else {
              cardBg = "bg-[#1c2e1e]/20 border-emerald-900/30";
              powerBadgeColor = "bg-[#163519] text-emerald-400 border border-emerald-800/20";
            }

            return (
              <motion.div
                key={`tracker-enemy-${enemy.id}-${idx}`}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                className={`flex items-center justify-between p-2.5 rounded-sm border transition-all ${cardBg}`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-lg">{getMonsterEmoji(enemy.name)}</span>
                  <div>
                    <h3 className="font-serif font-medium text-xs text-gray-100">{enemy.name}</h3>
                    <p className="text-[9px] text-gold-muted/45 font-mono">
                      座標: ({enemy.row}, {enemy.col}) {!isDefeated && (canDefeat ? '👊 撃破可能！' : '⚡ 戦力不足')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isDefeated ? (
                    <CheckCircle2 size={13} className="text-emerald-400" />
                  ) : (
                    <span className="text-[9px] font-mono px-1 py-0.5 rounded-sm text-amber-500 font-bold bg-amber-950/20">WANTED</span>
                  )}
                  <div className={`px-2 py-0.5 text-xs font-mono font-bold rounded-sm border ${powerBadgeColor}`}>
                    <span>⚔️</span>
                    <span>{enemy.power}</span>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Real-time Battle Logs Terminal */}
      <h3 className="text-[9px] text-rose-500 font-mono tracking-widest uppercase mb-1 flex items-center gap-1">
        <ShieldAlert size={12} className="text-rose-400" strokeWidth={2.5} />
        <span>BATTLE LOGS TRANSMISSION</span>
      </h3>
      <div className="bg-obsidian-deep rounded-sm p-3 border border-obsidian-border h-36 overflow-y-auto mb-1 font-mono text-xs flex flex-col gap-1 text-[#c0c0c8] shadow-inner">
        {battleLog.length === 0 ? (
          <div className="text-gold-muted/45 italic text-center py-8 text-[11px] font-sans">
            「出発」して勇者の散歩が動き出すと、<br/>
            敵や武器マス戦闘のリアルタイム実況がここに表示されます！
          </div>
        ) : (
          battleLog.map((log, index) => (
            <div key={`log-${index}`} className={`pb-0.5 leading-relaxed text-[11px] border-b border-obsidian-border/20 last:border-0 ${
              log.includes('勝利') || log.includes('撃破成功!') || log.includes('クリア') ? 'text-emerald-400 font-bold' : 
              log.includes('敗北') || log.includes('ゲームオーバー') || log.includes('落ちました') ? 'text-red-400 font-bold' : 
              log.includes('獲得') || log.includes('鍛錬') || log.includes('倍増') ? 'text-gold-accent font-semibold' : 'text-[#a2a2aa]'
            }`}>
              {log}
            </div>
          ))
        )}
      </div>

      {allClear && (
        <div className="mt-2 p-2 bg-[#12301b]/70 border border-emerald-500/30 text-emerald-300 rounded-sm text-[11px] text-center font-serif leading-relaxed animate-pulse">
          🎯 素晴らしい！すべての指名手配魔物を討伐しました！
        </div>
      )}

    </div>
  );
};
