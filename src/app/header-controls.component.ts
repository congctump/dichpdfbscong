import { Component, ChangeDetectionStrategy, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, FileText, User, Zap, Key, UserPlus } from 'lucide-angular';
import { SearchBarComponent } from './search-bar.component';

@Component({
  selector: 'app-header-controls',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, SearchBarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="bg-white border-b border-slate-200 relative z-40">
      <div class="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-8 py-3 md:min-h-16 md:py-2 flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-4">
        <div class="flex flex-wrap items-center gap-3 sm:gap-4">
          <!-- Logo and Title -->
          <div class="flex items-center gap-2.5">
            <div class="bg-indigo-600 text-white p-1.5 rounded-lg shrink-0">
              <lucide-icon [img]="FileText" class="w-5 h-5" aria-hidden="true"></lucide-icon>
            </div>
            <div>
              <h1 class="text-lg sm:text-xl font-bold font-display tracking-tight text-slate-900 leading-tight">
                PDF silaTranslator
              </h1>
              <div class="flex flex-wrap items-center gap-1.5 mt-1">
                <button 
                  type="button"
                  [disabled]="isProcessing"
                  (click)="onOpenApiKeyModal()"
                  title="{{ isProcessing ? 'Không thể cấu hình khi đang xử lý' : (hasUserApiKey ? 'Sửa API Key & Endpoint của bạn' : 'Cấu hình API Key của bạn') }}"
                  class="flex items-center gap-1 text-[11px] font-medium transition-colors focus:outline-none text-left whitespace-nowrap"
                  [class.cursor-not-allowed]="isProcessing"
                  [class.cursor-pointer]="!isProcessing"
                  [ngClass]="hasUserApiKey ? (isClaudeActive() ? 'text-amber-700 hover:text-amber-800' : 'text-emerald-600 hover:text-emerald-700') : (isProcessing ? 'text-slate-400' : 'text-slate-600 hover:text-indigo-600 underline decoration-slate-300 hover:decoration-indigo-600 underline-offset-2')"
                >
                  <lucide-icon [img]="Key" class="w-3 h-3 shrink-0"></lucide-icon>
                  <span>
                    @if (hasUserApiKey) {
                      @if (isClaudeActive()) {
                        Claude · {{ userCustomModel || 'claude-sonnet-4-5' }}
                      } @else if (isOpenAiActive()) {
                        ChatGPT · {{ userCustomModel || 'gpt-4o-mini' }}
                      } @else {
                        {{ userBaseUrl ? 'Key cá nhân (' + getDomain(userBaseUrl) + ')' : 'Đang dùng key của bạn' }}
                      }
                    } @else {
                      Cấu hình API Key
                    }
                  </span>
                </button>
                @if (!isOpenAiActive()) {
                  <button
                    type="button"
                    [disabled]="isProcessing"
                    (click)="onOpenOpenAiKeyModal()"
                    title="Thêm API Key ChatGPT từ https://platform.openai.com/"
                    class="px-1.5 py-0.5 rounded border border-emerald-200 bg-emerald-50 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 transition-colors focus:outline-none whitespace-nowrap"
                    [class.cursor-not-allowed]="isProcessing"
                    [class.cursor-pointer]="!isProcessing"
                    [class.opacity-50]="isProcessing"
                  >
                    + API ChatGPT
                  </button>
                }
                @if (!isClaudeActive()) {
                  <button
                    type="button"
                    [disabled]="isProcessing"
                    (click)="onOpenClaudeKeyModal()"
                    title="Thêm API Key Claude bên thứ 3 (Anthropic, OpenRouter, OneAPI, NewAPI hoặc proxy)"
                    class="px-1.5 py-0.5 rounded border border-amber-300 bg-amber-50 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 hover:text-amber-900 transition-colors focus:outline-none whitespace-nowrap"
                    [class.cursor-not-allowed]="isProcessing"
                    [class.cursor-pointer]="!isProcessing"
                    [class.opacity-50]="isProcessing"
                  >
                    + API Claude
                  </button>
                }
              </div>
            </div>
          </div>

          <!-- Model Toggle -->
          <div class="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200" role="radiogroup" aria-label="Lựa chọn mô hình AI">
            <button 
              type="button"
              role="radio"
              [disabled]="isProcessing"
              [attr.aria-checked]="selectedModel === 'gemini-3.6-flash-high'"
              (click)="onModelChange('gemini-3.6-flash-high')"
              class="group relative flex items-center gap-1.5 px-2.5 py-1 rounded-md text-sm font-medium transition-all"
              [class.cursor-not-allowed]="isProcessing"
              [class.cursor-pointer]="!isProcessing"
              [class.opacity-60]="isProcessing && selectedModel !== 'gemini-3.6-flash-high'"
              [ngClass]="selectedModel === 'gemini-3.6-flash-high' ? 'bg-indigo-600 text-white shadow-sm ring-1 ring-indigo-500' : (isProcessing ? 'text-slate-400' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50')"
            >
              <lucide-icon [img]="Zap" class="w-4 h-4 text-amber-300"></lucide-icon>
              <span>3.6 Flash High</span>
              <!-- Custom Tooltip for 3.6 Flash High -->
              <div class="absolute top-full left-1/2 -translate-x-1/2 mt-2.5 w-60 sm:w-72 p-2.5 bg-slate-800 text-slate-100 text-xs text-left rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 pointer-events-none border border-slate-700">
                <span class="font-semibold text-emerald-400">[Khuyên dùng Y Khoa]</span> - Sử dụng model Gemini 3.6 Flash với tư duy cao (High Thinking Level) để dịch tài liệu Anh Y Khoa chuẩn xác.
                <div class="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-slate-800 border-t border-l border-slate-700 rotate-45 transform origin-center"></div>
              </div>
            </button>
            <button 
              type="button"
              role="radio"
              [disabled]="isProcessing"
              [attr.aria-checked]="selectedModel === 'gemini-pro-latest'"
              (click)="onModelChange('gemini-pro-latest')"
              class="group relative flex items-center gap-1.5 px-2.5 py-1 rounded-md text-sm font-medium transition-all"
              [class.cursor-not-allowed]="isProcessing"
              [class.cursor-pointer]="!isProcessing"
              [class.opacity-60]="isProcessing && selectedModel !== 'gemini-pro-latest'"
              [ngClass]="selectedModel === 'gemini-pro-latest' ? 'bg-amber-50 text-amber-700 shadow-[0_0_12px_rgba(251,191,36,0.4)] ring-1 ring-amber-300/50' : (isProcessing ? 'text-slate-400' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50')"
            >
              <lucide-icon [img]="User" class="w-4 h-4"></lucide-icon>
              <span>Pro</span>
              <!-- Custom Tooltip for Pro -->
              <div class="absolute top-full left-1/2 -translate-x-1/2 mt-2.5 w-56 sm:w-64 p-2.5 bg-slate-800 text-slate-100 text-xs text-left rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 pointer-events-none border border-slate-700">
                Sử dụng model Gemini Pro Latest cho các tài liệu phức tạp tổng quát.
                <div class="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-slate-800 border-t border-l border-slate-700 rotate-45 transform origin-center"></div>
              </div>
            </button>
            <button 
              type="button"
              role="radio"
              [disabled]="isProcessing"
              [attr.aria-checked]="selectedModel === 'gemini-flash-latest'"
              (click)="onModelChange('gemini-flash-latest')"
              class="group relative flex items-center gap-1.5 px-2.5 py-1 rounded-md text-sm font-medium transition-all"
              [class.cursor-not-allowed]="isProcessing"
              [class.cursor-pointer]="!isProcessing"
              [class.opacity-60]="isProcessing && selectedModel !== 'gemini-flash-latest'"
              [ngClass]="selectedModel === 'gemini-flash-latest' ? 'bg-amber-50 text-amber-700 shadow-[0_0_12px_rgba(251,191,36,0.4)] ring-1 ring-amber-300/50' : (isProcessing ? 'text-slate-400' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50')"
            >
              <lucide-icon [img]="Zap" class="w-4 h-4"></lucide-icon>
              <span>Flash</span>
              <!-- Custom Tooltip for Flash -->
              <div class="absolute top-full left-1/2 -translate-x-1/2 mt-2.5 w-56 sm:w-64 p-2.5 bg-slate-800 text-slate-100 text-xs text-left rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 pointer-events-none border border-slate-700">
                Model Gemini Flash tốc độ nhanh cho nội dung thông thường.
                <div class="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-slate-800 border-t border-l border-slate-700 rotate-45 transform origin-center"></div>
              </div>
            </button>
          </div>


        </div>
        
        <div class="flex items-center gap-2.5">
          <app-search-bar [isProcessing]="isProcessing" (activateTranslateSkill)="activateTranslateSkill.emit()"></app-search-bar>
          <button
            type="button"
            (click)="openAuthModal.emit()"
            class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            [ngClass]="isAuthenticated
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
              : 'bg-indigo-600 border-indigo-600 text-white hover:bg-indigo-700 shadow-xs'"
            [title]="isAuthenticated ? 'Xem tài khoản của bạn' : 'Đăng nhập hoặc tạo tài khoản miễn phí'"
          >
            @if (isAuthenticated && userPhotoUrl) {
              <img
                [src]="userPhotoUrl"
                [alt]="userDisplayName || 'Tài khoản'"
                class="w-4 h-4 rounded-full object-cover shrink-0"
                referrerpolicy="no-referrer"
              />
            } @else {
              <lucide-icon [img]="isAuthenticated ? User : UserPlus" class="w-3.5 h-3.5" aria-hidden="true"></lucide-icon>
            }
            <span class="max-w-[120px] truncate">
              {{ isAuthenticated ? (userDisplayName || 'Tài khoản') : 'Đăng nhập' }}
            </span>
          </button>
        </div>
      </div>
    </header>
  `
})
export class HeaderControlsComponent {
  readonly FileText = FileText;
  readonly User = User;
  readonly Zap = Zap;
  readonly Key = Key;
  readonly UserPlus = UserPlus;

  @Input() isProcessing = false;
  @Input() selectedModel: 'gemini-3.6-flash-high' | 'gemini-pro-latest' | 'gemini-flash-latest' = 'gemini-3.6-flash-high';
  @Input() hasUserApiKey = false;
  @Input() userApiKey = '';
  @Input() userBaseUrl = '';
  @Input() userCustomModel = '';
  @Input() isAuthenticated = false;
  @Input() userDisplayName = '';
  @Input() userPhotoUrl = '';
  
  @Output() modelChange = new EventEmitter<'gemini-3.6-flash-high' | 'gemini-pro-latest' | 'gemini-flash-latest'>();
  @Output() openApiKeyModal = new EventEmitter<void>();
  @Output() openOpenAiKeyModal = new EventEmitter<void>();
  @Output() openClaudeKeyModal = new EventEmitter<void>();
  @Output() activateTranslateSkill = new EventEmitter<void>();
  @Output() openAuthModal = new EventEmitter<void>();

  isOpenAiActive(): boolean {
    if (!this.hasUserApiKey) return false;
    return (this.userBaseUrl || '').toLowerCase().includes('openai.com');
  }

  isClaudeActive(): boolean {
    if (!this.hasUserApiKey) return false;
    const url = (this.userBaseUrl || '').toLowerCase();
    const model = (this.userCustomModel || '').toLowerCase();
    const key = (this.userApiKey || '').trim();
    return url.includes('anthropic') || url.includes('/messages') || key.startsWith('sk-ant-') || model.includes('claude');
  }

  getDomain(url: string): string {
    if (!url) return '';
    try {
      return new URL(url).hostname;
    } catch {
      return url;
    }
  }

  onModelChange(model: 'gemini-3.6-flash-high' | 'gemini-pro-latest' | 'gemini-flash-latest') {
    this.modelChange.emit(model);
  }

  onOpenApiKeyModal() {
    this.openApiKeyModal.emit();
  }

  onOpenOpenAiKeyModal() {
    this.openOpenAiKeyModal.emit();
  }

  onOpenClaudeKeyModal() {
    this.openClaudeKeyModal.emit();
  }
}
