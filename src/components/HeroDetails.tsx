/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { PlayerHero, GameSettings } from '../types';
import { Shield, Sword, Heart, Volume2, VolumeX, Eye, Play, Square, FastForward, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface HeroDetailsProps {
  hero: PlayerHero;
  settings: GameSettings;
  onToggleMute: () => void;
  onSpeedChange: (speed: number) => void;
  onResetHero: () => void;
  onStartWalking: () => void;
  onPauseWalking: () => void;
}

export const HeroDetails: React.FC<HeroDetailsProps> = ({
  hero,
  settings,
  onToggleMute,
  onSpeedChange,
  onResetHero,
  onStartWalking,
  onPauseWalking
}) => {
  // Helper to choose corresponding color for status
  const getStatusBadge = () => {
    switch (hero.status) {
      case 'idle':
        return { text: '出撃待機中', color: 'bg-obsidian-deep text-gold-muted border-obsidian-border' };
      case 'walking':
        return { text: '進行中...', color: 'bg-[#133020] text-emerald-400 border-emerald-900/50 animate-pulse' };
      case 'blocked':
        return { text: '道が途切れている！', color: 'bg-[#3f200c] text-gold-accent border-amber-900/30' };
      case 'battling':
        return { text: '魔物と交戦中⚔️', color: 'bg-[#401212] text-red-400 border-red-900/40 animate-pulse' };
      case 'victory':
        return { text: '完全制覇！ビクトリー！🏆', color: 'bg-gradient-to-r from-[#382b0e] to-obsidian-panel text-gold-accent border-gold-accent/30 font-serif' };
      case 'defeated':
        return { text: '敗北... 修行し直そう！', color: 'bg-[#3c0c0c] text-red-405 border-red-900/50' };
    }
  };

  const statusInfo = getStatusBadge();

  // Helper for weapon description based on power levels
  const getWeaponAndShield = (pow: number) => {
    let weapon = 'ひのきの棒';
    let shield = '布の服';
    if (pow >= 1000) {
      weapon = '滅魔 of 神殺し大剣';
      shield = '極神アストラルアーマー';
    } else if (pow >= 500) {
      weapon = '天空聖剣エクスカリバー';
      shield = 'ドラゴンベイル甲冑';
    } else if (pow >= 250) {
      weapon = 'ルーンブレイド';
      shield = '神無の盾';
    } else if (pow >= 100) {
      weapon = '鋼鉄の斬魔剣';
      shield = '騎士の鉄鎧';
    } else if (pow >= 40) {
      weapon = '青銅の長剣';
      shield = 'カサカサの革鎧';
    }
    return { weapon, shield };
  };

  const gear = getWeaponAndShield(hero.power);

  return (
    <div id="hero-details" className="bg-obsidian-panel border border-obsidian-border rounded-sm p-5 text-[#e0e0e0] shadow-xl max-w-full">
      {/* Upper Status Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-obsidian-border pb-4 mb-4">
        <div>
          <span className="text-[9px] text-gold-muted font-mono tracking-widest uppercase block mb-0.5">HERO STATUS</span>
          <h2 className="text-lg font-serif font-semibold text-gold-accent flex items-center gap-2.5">
            <span>🛡️ 導きの勇者</span>
            <span className="text-xs px-2.5 py-0.5 rounded-sm bg-gold-accent/10 text-gold-accent border border-gold-accent/20 font-sans font-medium">Level {hero.level}</span>
          </h2>
        </div>
        
        {/* Control and Mute Buttons */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            id="toggle-mute-btn"
            onClick={onToggleMute}
            className="p-2 bg-obsidian-board hover:bg-obsidian-panel rounded-sm text-gold-muted hover:text-gold-accent hover:border-gold-accent transition-all duration-150 border border-obsidian-border cursor-pointer"
            title={settings.isMuted ? 'ミュート解除' : '消音'}
          >
            {settings.isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          
          <button
            id="reset-hero-btn"
            onClick={onResetHero}
            className="flex items-center gap-1.5 py-2 px-3 bg-red-950/10 hover:bg-red-950/20 border border-red-900/30 rounded-sm text-red-400 text-xs font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw size={14} />
            <span>最初からやり直す</span>
          </button>
        </div>
      </div>

      {/* Main Stats Display */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
        
        {/* Combat Power Dashboard */}
        <div id="combat-power" className="bg-gradient-to-br from-[#1c1f26] to-[#15171c] rounded-sm p-4 border border-gold-accent/10 flex items-center gap-4 shadow-inner">
          <div className="p-3 bg-gold-accent/10 rounded-sm text-gold-accent">
            <Sword size={26} className="animate-pulse" />
          </div>
          <div className="flex-1">
            <div className="text-[10px] text-gold-muted font-mono tracking-wider">現在の戦闘力</div>
            <div className="text-3xl font-serif font-black text-gold-accent flex items-baseline gap-1 mt-0.5">
              {hero.power}
              <span className="text-[10px] font-sans font-black text-gold-muted/60 ml-1">POW</span>
            </div>
            {/* Visual power bar */}
            <div className="w-full bg-obsidian-deep h-1.5 rounded-sm mt-2 overflow-hidden border border-obsidian-border">
              <div 
                className="bg-gold-accent h-full transition-all duration-300"
                style={{ width: `${Math.min(100, (hero.power / 400) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Equipment Displays */}
        <div id="equipment-status" className="bg-obsidian-board/50 rounded-sm p-4 border border-obsidian-border flex flex-col justify-center gap-2">
          <div className="flex items-center gap-2 text-xs text-[#e0e0e0]">
            <Sword size={14} className="text-gold-accent" />
            <span className="text-gold-muted font-mono tracking-wide">武器:</span>
            <span className="font-serif font-medium text-[#ffffff] truncate">{gear.weapon}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#e0e0e0]">
            <Shield size={14} className="text-blue-400/80" />
            <span className="text-gold-muted font-mono tracking-wide">防具:</span>
            <span className="font-serif font-medium text-[#ffffff] truncate">{gear.shield}</span>
          </div>
        </div>

        {/* Status Alarm Display */}
        <div id="status-alarm" className="bg-obsidian-board/50 rounded-sm p-4 border border-obsidian-border flex flex-col justify-center items-center">
          <div className="text-[10px] text-gold-muted tracking-wider mb-1.5 self-start font-mono">勇者の活動状況</div>
          <div className={`w-full text-center py-2 px-3 border rounded-sm text-xs font-bold tracking-wide ${statusInfo.color}`}>
            {statusInfo.text}
          </div>
        </div>
      </div>

      {/* Guide Controls */}
      <div className="bg-obsidian-deep/80 border border-obsidian-border rounded-sm p-3.5 flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-2">
          {hero.status === 'walking' ? (
            <button
              id="pause-walking-btn"
              onClick={onPauseWalking}
              className="px-5 py-2.5 bg-gold-accent hover:bg-[#b8942b] text-obsidian-deep font-serif font-bold rounded-sm text-xs flex items-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer"
            >
              <Square size={13} fill="currentColor" />
              <span>歩行を一時停止</span>
            </button>
          ) : (
            <button
              id="start-walking-btn"
              disabled={hero.status === 'victory' || hero.status === 'battling'}
              onClick={onStartWalking}
              className={`px-6 py-2.5 font-serif font-bold rounded-sm text-xs flex items-center gap-1.5 transition-all shadow-md active:scale-95 ${
                hero.status === 'victory' || hero.status === 'battling'
                ? 'bg-obsidian-board text-[#55555c] cursor-not-allowed border border-obsidian-border'
                : 'bg-gold-accent hover:bg-[#b8942b] text-obsidian-deep hover:shadow-lg cursor-pointer'
              }`}
            >
              <Play size={13} fill="currentColor" />
              <span>勇者を出発させる (歩行開通)</span>
            </button>
          )}

          {hero.status === 'blocked' && (
            <div className="text-xs text-gold-accent animate-pulse bg-gold-accent/5 px-2.5 py-2 rounded-sm border border-gold-accent/20 max-w-xs font-semibold">
              ⚠️ タイルを動かして道のりを繋げてください！
            </div>
          )}
        </div>

        {/* Speed Adjustment Controls */}
        <div className="flex items-center gap-1 bg-obsidian-panel border border-obsidian-border p-1 rounded-sm">
          <span className="text-[10px] text-gold-muted px-2 font-mono tracking-wider">歩行速度:</span>
          {[1, 1.5, 2.5].map((speed) => (
            <button
              key={speed}
              id={`speed-btn-${speed}`}
              onClick={() => onSpeedChange(speed)}
              className={`px-3 py-1 text-xs font-mono rounded-sm font-semibold transition-all cursor-pointer ${
                settings.gameSpeed === speed
                  ? 'bg-gold-accent text-obsidian-deep shadow-sm'
                  : 'text-gold-muted hover:text-[#e0e0e0] hover:bg-obsidian-board'
              }`}
            >
              x{speed}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
