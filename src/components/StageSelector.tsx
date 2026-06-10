/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Stage } from '../types';
import { Award, Star, ListCollapse, Compass, ArrowRight, ShieldCheck, UserCheck } from 'lucide-react';
import { motion } from 'motion/react';

interface StageSelectorProps {
  stages: Stage[];
  currentStageId: number;
  completedStages: number[]; // e.g. [1, 2]
  onSelectStage: (stageId: number) => void;
}

export const StageSelector: React.FC<StageSelectorProps> = ({
  stages,
  currentStageId,
  completedStages,
  onSelectStage
}) => {
  return (
    <div id="stage-selector-wrap" className="bg-obsidian-panel border border-obsidian-border rounded-sm p-5 text-[#e0e0e0] shadow-xl max-w-full">
      
      {/* Selector Header */}
      <div className="border-b border-obsidian-border pb-3.5 mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Compass size={20} className="text-gold-accent" />
          <h2 className="text-md sm:text-base font-serif font-semibold tracking-wider text-gold-accent">冒険のステージ選択</h2>
        </div>
        
        {/* Progress badge */}
        <span className="text-xs bg-obsidian-deep px-3 py-1 rounded-sm border border-obsidian-border font-mono text-gold-muted">
          全制覇率: <strong className="text-gold-accent font-bold font-serif">{Math.round((completedStages.length / stages.length) * 100)}%</strong>
        </span>
      </div>

      {/* Grid listing the levels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3.5">
        {stages.map((stg) => {
          const isSelected = stg.id === currentStageId;
          const isCompleted = completedStages.includes(stg.id);
          const isUnlocked = stg.id === 1 || completedStages.includes(stg.id - 1) || isCompleted;

          // Compute highest power needed from allowed enemies
          const enemySpecialties = stg.allowedSpecialties.filter(spec => spec.type === 'enemy');
          const bossMaxPower = enemySpecialties.length > 0
            ? Math.max(...enemySpecialties.map(spec => spec.value))
            : 0;

          return (
            <button
              key={`stg-btn-${stg.id}`}
              id={`stage-card-${stg.id}`}
              disabled={!isUnlocked}
              onClick={() => onSelectStage(stg.id)}
              className={`flex flex-col text-left p-4 rounded-sm border transition-all select-none relative group ${
                !isUnlocked 
                  ? 'bg-obsidian-deep/40 border-obsidian-border/40 opacity-40 cursor-not-allowed'
                  : isSelected
                  ? 'bg-gradient-to-br from-[#1c1f26] to-[#15171c] border-gold-accent shadow-lg shadow-gold-accent/5'
                  : 'bg-obsidian-board hover:bg-obsidian-panel border-obsidian-border hover:border-gold-accent/50 cursor-pointer'
              }`}
            >
              
              {/* Star rating for completed states */}
              {isCompleted && (
                <div className="absolute top-2.5 right-2 text-gold-accent flex items-center bg-gold-accent/5 px-2 py-0.5 rounded-sm border border-gold-accent/20 text-[9px] font-serif font-semibold tracking-widest uppercase">
                  <Star size={10} className="fill-current mr-0.5" />
                  <span>CLEAR</span>
                </div>
              )}

              <div className="text-[9px] text-gold-muted font-bold font-mono tracking-wider uppercase mb-1 flex items-center gap-1.5">
                <span>STAGE {stg.id}</span>
                {isSelected && (
                  <span className="w-1.5 h-1.5 bg-gold-accent rounded-full animate-ping" />
                )}
              </div>

              <h3 className={`font-serif font-medium text-sm truncate pr-14 ${isSelected ? 'text-gold-accent' : 'text-[#e0e0e0]'}`}>
                {stg.name.split(' (')[0]}
              </h3>

              <div className="flex items-center gap-2 mt-2.5 text-[11px] text-gold-muted border-t border-obsidian-border/40 pt-2 w-full">
                <span>盤面: <strong className="text-[#e5e5e5]">{stg.gridSize}×{stg.gridSize}</strong></span>
                <span className="text-gold-muted/30">•</span>
                <span>魔王: <strong className="text-gold-accent">⚔️{bossMaxPower}</strong></span>
              </div>

              {/* Locked overlay badge */}
              {!isUnlocked && (
                <div className="absolute inset-0 bg-obsidian-deep/90 rounded-sm flex flex-col items-center justify-center text-gold-muted transition-opacity">
                  <span className="text-[10px] font-serif tracking-widest text-[#8a8a92] mb-0.5 font-bold">LOCKED</span>
                  <span className="text-[8px] text-[#55555c]">前のステージをクリア</span>
                </div>
              )}

              {/* Arrow transition on hover */}
              {isUnlocked && !isSelected && (
                <div className="absolute bottom-2 right-2.5 opacity-0 group-hover:opacity-100 text-gold-accent transition-opacity">
                  <ArrowRight size={14} className="animate-pulse" />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
