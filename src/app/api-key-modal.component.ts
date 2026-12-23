import { Component, ChangeDetectionStrategy, EventEmitter, Input, Output, signal, OnInit, OnChanges, SimpleChanges, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, Key, X, ExternalLink, EyeOff, Eye, Trash2, Globe, Server, Cpu, CheckCircle2, AlertCircle, Loader2, Sparkles, Bot, Zap, ShieldCheck } from 'lucide-angular';
import { GeminiService } from './gemini.service';

export type ProviderPreset = 'gemini' | 'openai' | 'claude' | 'deepseek' | 'vilao' | 'custom';

@Component({
  selector: 'app-api-key-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200" role="dialog" aria-modal="true" aria-labelledby="api-key-title" (click)="closeModal.emit()" (keyup.escape)="closeModal.emit()" tabindex="-1">
      <div class="bg-white rounded-2xl shadow-2xl max-w-3xl w-full p-0 animate-in zoom-in-95 duration-200 overflow-hidden border border-slate-200/80" (click)="$event.stopPropagation()" (keydown)="$event.stopPropagation()" tabindex="-1">
        
        <!-- Header -->
        <div class="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div class="flex items-center gap-2.5">
            <div class="p-2 rounded-xl bg-indigo-600 text-white shadow-xs">
              <lucide-icon [img]="Key" class="w-5 h-5" aria-hidden="true"></lucide-icon>
            </div>
            <div>
              <h3 id="api-key-title" class="text-base font-bold text-slate-900">Cấu hình API Nhà cung cấp LLM</h3>
              <p class="text-xs text-slate-500 mt-0.5">Hỗ trợ Google Gemini, ChatGPT, Claude (bên thứ 3), DeepSeek & Proxy</p>
            </div>
          </div>
          <button (click)="closeModal.emit()" class="text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors focus:outline-none rounded-full p-2 cursor-pointer" aria-label="Đóng cấu hình">
            <lucide-icon [img]="XIcon" class="w-5 h-5" aria-hidden="true"></lucide-icon>
          </button>
        </div>

        <!-- Body -->
        <div class="p-6 max-h-[75vh] overflow-y-auto space-y-5">
          
          <!-- Provider Selection Cards / Tabs -->
          <div>
            <div class="text-xs uppercase text-slate-600 font-bold tracking-wider block mb-2.5">
              1. CHỌN NHÀ CUNG CẤP AI (PROVIDER)
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              
              <!-- Gemini -->
              <button 
                type="button"
                (click)="selectProvider('gemini')"
                class="p-3 rounded-xl border text-left transition-all relative flex flex-col justify-between cursor-pointer"
                [ngClass]="activeProvider() === 'gemini' 
                  ? 'border-indigo-500 bg-indigo-50/70 text-indigo-950 ring-2 ring-indigo-500/20 shadow-xs' 
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'"
              >
                <div class="flex items-center justify-between mb-1.5">
                  <span class="text-base font-bold">✨ Gemini</span>
                  @if (activeProvider() === 'gemini') {
                    <lucide-icon [img]="CheckCircle2" class="w-4 h-4 text-indigo-600"></lucide-icon>
                  }
                </div>
                <div class="text-[11px] text-slate-500 leading-tight">Google AI Studio (Mặc định)</div>
              </button>

              <!-- ChatGPT (OpenAI) -->
              <button 
                type="button"
                (click)="selectProvider('openai')"
                class="p-3 rounded-xl border text-left transition-all relative flex flex-col justify-between cursor-pointer"
                [ngClass]="activeProvider() === 'openai' 
                  ? 'border-emerald-500 bg-emerald-50/70 text-emerald-950 ring-2 ring-emerald-500/20 shadow-xs' 
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'"
              >
                <div class="flex items-center justify-between mb-1.5">
                  <span class="text-base font-bold">🤖 ChatGPT</span>
                  @if (activeProvider() === 'openai') {
                    <lucide-icon [img]="CheckCircle2" class="w-4 h-4 text-emerald-600"></lucide-icon>
                  }
                </div>
                <div class="text-[11px] text-slate-500 leading-tight">OpenAI (GPT-4.1, 4o, o4-mini)</div>
              </button>

              <!-- Claude (Anthropic / 3rd-party) -->
              <button 
                type="button"
                (click)="selectProvider('claude')"
                class="p-3 rounded-xl border text-left transition-all relative flex flex-col justify-between cursor-pointer"
                [ngClass]="activeProvider() === 'claude' 
                  ? 'border-amber-500 bg-amber-50/70 text-amber-950 ring-2 ring-amber-500/20 shadow-xs' 
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'"
              >
                <div class="flex items-center justify-between mb-1.5">
                  <span class="text-base font-bold">🟠 Claude</span>
                  @if (activeProvider() === 'claude') {
                    <lucide-icon [img]="CheckCircle2" class="w-4 h-4 text-amber-600"></lucide-icon>
                  }
                </div>
                <div class="text-[11px] text-slate-500 leading-tight">Bên thứ 3 / Anthropic</div>
              </button>

              <!-- DeepSeek -->
              <button 
                type="button"
                (click)="selectProvider('deepseek')"
                class="p-3 rounded-xl border text-left transition-all relative flex flex-col justify-between cursor-pointer"
                [ngClass]="activeProvider() === 'deepseek' 
                  ? 'border-blue-500 bg-blue-50/70 text-blue-950 ring-2 ring-blue-500/20 shadow-xs' 
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'"
              >
                <div class="flex items-center justify-between mb-1.5">
                  <span class="text-base font-bold">🐋 DeepSeek</span>
                  @if (activeProvider() === 'deepseek') {
                    <lucide-icon [img]="CheckCircle2" class="w-4 h-4 text-blue-600"></lucide-icon>
                  }
                </div>
                <div class="text-[11px] text-slate-500 leading-tight">DeepSeek V3 & R1</div>
              </button>

              <!-- Vilao.ai / Proxy -->
              <button 
                type="button"
                (click)="selectProvider('vilao')"
                class="p-3 rounded-xl border text-left transition-all relative flex flex-col justify-between cursor-pointer"
                [ngClass]="activeProvider() === 'vilao' 
                  ? 'border-purple-500 bg-purple-50/70 text-purple-950 ring-2 ring-purple-500/20 shadow-xs' 
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'"
              >
                <div class="flex items-center justify-between mb-1.5">
                  <span class="text-base font-bold">⚡ Vilao Proxy</span>
                  @if (activeProvider() === 'vilao') {
                    <lucide-icon [img]="CheckCircle2" class="w-4 h-4 text-purple-600"></lucide-icon>
                  }
                </div>
                <div class="text-[11px] text-slate-500 leading-tight">Proxy trung gian / OneAPI</div>
              </button>
            </div>
          </div>

          <!-- Provider Link & Status Banner -->
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200/70">
            <div class="flex items-center gap-1.5 text-slate-700">
              <lucide-icon [img]="ShieldCheck" class="w-4 h-4 text-emerald-600"></lucide-icon>
              <span>{{ getProviderBannerText() }}</span>
            </div>
            <a 
              [href]="getProviderKeyUrl()" 
              target="_blank" 
              rel="noopener noreferrer" 
              class="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800 hover:underline font-semibold transition-colors cursor-pointer"
            >
              <lucide-icon [img]="ExternalLink" class="w-3.5 h-3.5" aria-hidden="true"></lucide-icon>
              <span>Lấy API Key {{ getProviderName() }} tại đây</span>
            </a>
          </div>

          <!-- OpenAI / ChatGPT Quick Setup Guide -->
          @if (activeProvider() === 'openai') {
            <div class="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-xs text-emerald-950 space-y-1.5">
              <div class="font-bold flex items-center gap-1.5 text-emerald-900">
                <lucide-icon [img]="Sparkles" class="w-3.5 h-3.5 text-emerald-600"></lucide-icon>
                <span>Hướng dẫn nhanh lấy API Key ChatGPT từ platform.openai.com</span>
              </div>
              <ol class="list-decimal list-inside space-y-1 text-[11.5px] leading-relaxed text-emerald-900/90">
                <li>
                  Đăng nhập vào
                  <a href="https://platform.openai.com/" target="_blank" rel="noopener noreferrer" class="font-semibold underline hover:text-emerald-700">platform.openai.com</a>
                  và mở mục
                  <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" class="font-semibold underline hover:text-emerald-700">API Keys</a>.
                </li>
                <li>Nhấn <strong>Create new secret key</strong> rồi sao chép mã bắt đầu bằng <code class="font-mono text-[10.5px] bg-white/80 px-1 py-0.5 rounded border border-emerald-200">sk-proj-...</code> dán vào ô bên dưới.</li>
                <li>Nếu báo lỗi <strong>HTTP 429</strong>, hãy nạp/kiểm tra tín dụng tại mục <strong>Billing</strong> trên trang OpenAI Platform.</li>
              </ol>
            </div>
          }

          <!-- Claude 3rd-Party Quick Setup Guide -->
          @if (activeProvider() === 'claude') {
            <div class="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-950 space-y-2">
              <div class="font-bold flex items-center gap-1.5 text-amber-900">
                <lucide-icon [img]="Sparkles" class="w-3.5 h-3.5 text-amber-600"></lucide-icon>
                <span>Hỗ trợ API Claude bên thứ 3 (2 chuẩn giao thức)</span>
              </div>
              <p class="text-[11.5px] leading-relaxed text-amber-900/90">
                Nhập API Key (bắt đầu bằng <code class="font-mono text-[10.5px] bg-white/80 px-1 py-0.5 rounded border border-amber-200">sk-ant-...</code> hoặc <code class="font-mono text-[10.5px] bg-white/80 px-1 py-0.5 rounded border border-amber-200">sk-...</code>) và Base URL từ nhà cung cấp bên thứ 3 của bạn. Chọn nhanh mẫu giao thức:
              </p>
              <div class="flex flex-wrap gap-2">
                <button
                  type="button"
                  (click)="applyClaudeProtocol('anthropic')"
                  class="px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer"
                  [ngClass]="isClaudeOpenAiGateway()
                    ? 'bg-white border-amber-200 text-amber-800 hover:bg-amber-100/60'
                    : 'bg-amber-600 border-amber-600 text-white'"
                >
                  Anthropic (/v1/messages)
                </button>
                <button
                  type="button"
                  (click)="applyClaudeProtocol('openrouter')"
                  class="px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer"
                  [ngClass]="isClaudeOpenAiGateway()
                    ? 'bg-amber-600 border-amber-600 text-white'
                    : 'bg-white border-amber-200 text-amber-800 hover:bg-amber-100/60'"
                >
                  OpenRouter / Proxy (/v1/chat/completions)
                </button>
              </div>
            </div>
          }

          <!-- API Key Input -->
          <div>
            <label for="custom-api-key-field" class="text-xs uppercase text-slate-600 font-bold tracking-wider block mb-2">
              2. NHẬP API KEY {{ getProviderName().toUpperCase() }}
            </label>
            <div class="relative">
              <input 
                id="custom-api-key-field"
                [type]="showKeyPlain() ? 'text' : 'password'"
                [(ngModel)]="tempApiKey"
                (keydown.enter)="onSaveApiKey()"
                class="block w-full pl-3.5 pr-10 py-2.5 border border-slate-300 rounded-xl bg-slate-50/50 text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm font-mono tracking-wide"
                [placeholder]="getApiKeyPlaceholder()"
              >
              <button 
                type="button" 
                (click)="toggleShowKeyPlain()"
                class="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                aria-label="Hiện/Ẩn API Key"
              >
                <lucide-icon [img]="showKeyPlain() ? EyeOff : Eye" class="w-4 h-4"></lucide-icon>
              </button>
            </div>
            <p class="text-[11px] text-slate-500 mt-1.5 italic">
              API Key được lưu bảo mật trong trình duyệt của bạn (<code class="font-mono text-[10px] bg-slate-100 px-1 py-0.5 rounded text-indigo-600">LocalStorage</code>), không lưu trữ qua máy chủ trung gian.
            </p>
          </div>

          <!-- Base URL Endpoint -->
          <div class="pt-2 border-t border-slate-100">
            <div class="flex items-center justify-between mb-2">
              <label for="custom-base-url" class="text-xs uppercase text-slate-600 font-bold tracking-wider flex items-center gap-1.5">
                <lucide-icon [img]="Globe" class="w-3.5 h-3.5 text-slate-500"></lucide-icon>
                <span>3. BASE URL / ENDPOINT</span>
              </label>
              @if (tempBaseUrl) {
                <button type="button" (click)="resetEndpointForActiveProvider()" class="text-[11px] text-indigo-600 hover:text-indigo-800 hover:underline cursor-pointer">
                  Mặc định theo nhà cung cấp
                </button>
              }
            </div>
            
            <input 
              id="custom-base-url"
              type="text"
              [(ngModel)]="tempBaseUrl"
              (keydown.enter)="onSaveApiKey()"
              class="block w-full px-3.5 py-2.5 border border-slate-300 rounded-xl bg-slate-50/50 text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm font-mono"
              [placeholder]="getEndpointPlaceholder()"
            >
          </div>

          <!-- Model Choice / Suggestions -->
          <div class="pt-2 border-t border-slate-100">
            <div class="flex items-center justify-between mb-2">
              <label for="custom-proxy-model" class="text-xs uppercase text-slate-600 font-bold tracking-wider flex items-center gap-1.5">
                <lucide-icon [img]="Cpu" class="w-3.5 h-3.5 text-slate-500"></lucide-icon>
                <span>4. MÔ HÌNH (MODEL NAME)</span>
              </label>
            </div>
            <input 
              id="custom-proxy-model"
              type="text"
              [(ngModel)]="tempCustomModel"
              (keydown.enter)="onSaveApiKey()"
              class="block w-full px-3.5 py-2.5 border border-slate-300 rounded-xl bg-slate-50/50 text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm font-mono"
              [placeholder]="getModelPlaceholder()"
            >
            <div class="mt-2 flex flex-wrap items-center gap-1.5">
              <span class="text-xs text-slate-500 font-medium">Gợi ý cho {{ getProviderName() }}:</span>
              @for (m of getModelSuggestions(); track m) {
                <button 
                  type="button" 
                  (click)="tempCustomModel = m"
                  class="px-2.5 py-1 text-xs rounded-lg border transition-all cursor-pointer font-mono"
                  [ngClass]="tempCustomModel === m ? 'bg-indigo-100 border-indigo-300 text-indigo-800 font-semibold' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'"
                >
                  {{ m }}
                </button>
              }
            </div>
          </div>

          <!-- Test Connection Section -->
          <div class="pt-3 border-t border-slate-100">
            <div class="flex items-center justify-between">
              <button 
                type="button"
                (click)="onTestConnection()"
                [disabled]="isTestingConnection() || !tempApiKey.trim()"
                class="px-4 py-2.5 text-xs font-semibold rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2 cursor-pointer shadow-xs"
              >
                @if (isTestingConnection()) {
                  <lucide-icon [img]="Loader2" class="w-4 h-4 animate-spin"></lucide-icon>
                  <span>Đang kiểm tra kết nối {{ getProviderName() }}...</span>
                } @else {
                  <lucide-icon [img]="Sparkles" class="w-4 h-4 text-indigo-600"></lucide-icon>
                  <span>Kiểm tra kết nối (Test Connection)</span>
                }
              </button>
            </div>

            @if (testResult()) {
              <div 
                class="mt-3 p-3.5 rounded-xl text-xs leading-relaxed flex items-start gap-2.5 border animate-in fade-in"
                [ngClass]="testResult()?.success ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-red-50 border-red-200 text-red-900'"
              >
                <lucide-icon [img]="testResult()?.success ? CheckCircle2 : AlertCircle" class="w-4 h-4 shrink-0 mt-0.5" [ngClass]="testResult()?.success ? 'text-emerald-600' : 'text-red-600'"></lucide-icon>
                <div class="whitespace-pre-wrap break-words font-medium">
                  {{ testResult()?.message }}
                </div>
              </div>
            }
          </div>

        </div>

        <!-- Footer Actions -->
        <div class="p-5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-3">
          <div>
            @if (hasUserApiKey) {
              <button 
                type="button" 
                (click)="onClearApiKey()" 
                class="px-4 py-2 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <lucide-icon [img]="Trash2" class="w-3.5 h-3.5" aria-hidden="true"></lucide-icon>
                <span>Xóa Key cá nhân</span>
              </button>
            }
          </div>
          <div class="flex gap-2.5">
            <button 
              type="button" 
              (click)="closeModal.emit()" 
              class="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-all cursor-pointer"
            >
              Đóng
            </button>
            <button 
              type="button"
              (click)="onSaveApiKey()" 
              class="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow-sm shadow-indigo-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 cursor-pointer"
            >
              Lưu và áp dụng
            </button>
          </div>
        </div>

      </div>
    </div>
  `
})
export class ApiKeyModalComponent implements OnInit, OnChanges {
  private geminiService = inject(GeminiService);

  readonly Key = Key;
  readonly XIcon = X;
  readonly ExternalLink = ExternalLink;
  readonly EyeOff = EyeOff;
  readonly Eye = Eye;
  readonly Trash2 = Trash2;
  readonly Globe = Globe;
  readonly Server = Server;
  readonly Cpu = Cpu;
  readonly CheckCircle2 = CheckCircle2;
  readonly AlertCircle = AlertCircle;
  readonly Loader2 = Loader2;
  readonly Sparkles = Sparkles;
  readonly Bot = Bot;
  readonly Zap = Zap;
  readonly ShieldCheck = ShieldCheck;

  @Input() initialApiKey = '';
  @Input() initialBaseUrl = '';
  @Input() initialCustomModel = '';
  @Input() initialProvider: ProviderPreset | null = null;
  @Input() hasUserApiKey = false;
  
  @Output() save = new EventEmitter<{ apiKey: string; baseUrl: string; customModel: string }>();
  @Output() clear = new EventEmitter<void>();
  @Output() closeModal = new EventEmitter<void>();

  tempApiKey = '';
  tempBaseUrl = '';
  tempCustomModel = '';
  showKeyPlain = signal<boolean>(false);
  isTestingConnection = signal<boolean>(false);
  testResult = signal<{ success: boolean; message: string } | null>(null);

  activeProvider = signal<ProviderPreset>('gemini');

  ngOnInit() {
    this.tempApiKey = this.initialApiKey;
    this.tempBaseUrl = this.initialBaseUrl;
    this.tempCustomModel = this.initialCustomModel;
    if (this.initialProvider) {
      this.applyInitialProviderOverride(this.initialProvider);
    } else {
      this.detectInitialProvider();
    }
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['initialApiKey'] && changes['initialApiKey'].currentValue !== undefined) {
      this.tempApiKey = changes['initialApiKey'].currentValue;
    }
    if (changes['initialBaseUrl'] && changes['initialBaseUrl'].currentValue !== undefined) {
      this.tempBaseUrl = changes['initialBaseUrl'].currentValue;
    }
    if (changes['initialCustomModel'] && changes['initialCustomModel'].currentValue !== undefined) {
      this.tempCustomModel = changes['initialCustomModel'].currentValue;
    }
    if (changes['initialProvider'] && changes['initialProvider'].currentValue) {
      this.applyInitialProviderOverride(changes['initialProvider'].currentValue);
    } else {
      this.detectInitialProvider();
    }
  }

  private applyInitialProviderOverride(preset: ProviderPreset) {
    this.activeProvider.set(preset);
    this.testResult.set(null);
    if (preset === 'openai') {
      if (!this.tempBaseUrl.toLowerCase().includes('openai.com')) {
        this.tempBaseUrl = 'https://api.openai.com/v1';
      }
      if (!this.tempCustomModel || /gemini|deepseek|claude/i.test(this.tempCustomModel)) {
        this.tempCustomModel = 'gpt-4.1-mini';
      }
    } else if (preset === 'claude') {
      if (!this.tempBaseUrl || /openai\.com|deepseek\.com|googleapis\.com/i.test(this.tempBaseUrl)) {
        this.tempBaseUrl = 'https://api.anthropic.com/v1';
      }
      if (!this.tempCustomModel || /gemini|deepseek|gpt|o4|o3|o1/i.test(this.tempCustomModel)) {
        this.tempCustomModel = 'claude-sonnet-4-5';
      }
    } else {
      this.selectProvider(preset);
    }
  }

  private detectInitialProvider() {
    const url = (this.tempBaseUrl || '').toLowerCase();
    const model = (this.tempCustomModel || '').toLowerCase();
    const key = (this.tempApiKey || '').trim();

    if (url.includes('anthropic') || url.includes('/messages') || model.includes('claude') || key.startsWith('sk-ant-')) {
      this.activeProvider.set('claude');
    } else if (url.includes('openai.com') || model.includes('gpt') || model.includes('o4') || model.includes('o3') || model.includes('o1')) {
      this.activeProvider.set('openai');
    } else if (url.includes('deepseek') || model.includes('deepseek')) {
      this.activeProvider.set('deepseek');
    } else if (url.includes('vilao.ai')) {
      this.activeProvider.set('vilao');
    } else if (url && !url.includes('googleapis.com')) {
      this.activeProvider.set('custom');
    } else {
      this.activeProvider.set('gemini');
    }
  }

  isClaudeOpenAiGateway(): boolean {
    const url = (this.tempBaseUrl || '').toLowerCase();
    return url.includes('openrouter.ai') || url.includes('/chat/completions');
  }

  applyClaudeProtocol(mode: 'anthropic' | 'openrouter') {
    this.testResult.set(null);
    if (mode === 'anthropic') {
      this.tempBaseUrl = 'https://api.anthropic.com/v1';
      if (!this.tempCustomModel || this.tempCustomModel.startsWith('anthropic/') || !this.tempCustomModel.includes('claude')) {
        this.tempCustomModel = 'claude-sonnet-4-5';
      }
    } else {
      this.tempBaseUrl = 'https://openrouter.ai/api/v1';
      if (!this.tempCustomModel || !this.tempCustomModel.includes('claude')) {
        this.tempCustomModel = 'anthropic/claude-sonnet-4.5';
      } else if (!this.tempCustomModel.startsWith('anthropic/')) {
        this.tempCustomModel = `anthropic/${this.tempCustomModel}`;
      }
    }
  }

  selectProvider(preset: ProviderPreset) {
    this.activeProvider.set(preset);
    this.testResult.set(null);

    switch (preset) {
      case 'gemini':
        this.tempBaseUrl = '';
        this.tempCustomModel = '';
        break;
      case 'openai':
        this.tempBaseUrl = 'https://api.openai.com/v1';
        if (!this.tempCustomModel || this.tempCustomModel.includes('gemini') || this.tempCustomModel.includes('deepseek') || this.tempCustomModel.includes('claude')) {
          this.tempCustomModel = 'gpt-4.1-mini';
        }
        break;
      case 'claude':
        if (!this.tempBaseUrl || /openai\.com|deepseek\.com|googleapis\.com|vilao\.ai/i.test(this.tempBaseUrl)) {
          this.tempBaseUrl = 'https://api.anthropic.com/v1';
        }
        if (!this.tempCustomModel || /gemini|deepseek|gpt|o4|o3|o1/i.test(this.tempCustomModel)) {
          this.tempCustomModel = 'claude-sonnet-4-5';
        }
        break;
      case 'deepseek':
        this.tempBaseUrl = 'https://api.deepseek.com/v1';
        if (!this.tempCustomModel || this.tempCustomModel.includes('gemini') || this.tempCustomModel.includes('gpt') || this.tempCustomModel.includes('claude')) {
          this.tempCustomModel = 'deepseek-chat';
        }
        break;
      case 'vilao':
        this.tempBaseUrl = 'https://api.vilao.ai/v1';
        if (!this.tempCustomModel || this.tempCustomModel.includes('gpt') || this.tempCustomModel.includes('deepseek') || this.tempCustomModel.includes('claude')) {
          this.tempCustomModel = 'gemini-3.6-flash-high';
        }
        break;
      case 'custom':
        break;
    }
  }

  resetEndpointForActiveProvider() {
    this.selectProvider(this.activeProvider());
  }

  getProviderName(): string {
    switch (this.activeProvider()) {
      case 'gemini': return 'Google Gemini';
      case 'openai': return 'ChatGPT (OpenAI)';
      case 'claude': return 'Claude (bên thứ 3)';
      case 'deepseek': return 'DeepSeek';
      case 'vilao': return 'Vilao.ai Proxy';
      case 'custom': return 'Proxy Tùy chỉnh';
    }
  }

  getProviderBannerText(): string {
    switch (this.activeProvider()) {
      case 'gemini': return 'Google Gemini API chính thức từ AI Studio.';
      case 'openai': return 'OpenAI API chính thức từ platform.openai.com (GPT-4.1, GPT-4o, o4-mini).';
      case 'claude': return 'Hỗ trợ Claude qua Anthropic (/v1/messages) hoặc mọi proxy bên thứ 3 (/v1/chat/completions).';
      case 'deepseek': return 'DeepSeek API chính thức (DeepSeek-V3 & DeepSeek-R1 tiết kiệm chi phí).';
      case 'vilao': return 'Vilao.ai Proxy OpenAI-compatible chuyển tiếp siêu tốc.';
      case 'custom': return 'Máy chủ Proxy OpenAI-compatible tùy chỉnh của bạn.';
    }
  }

  getProviderKeyUrl(): string {
    switch (this.activeProvider()) {
      case 'gemini': return 'https://aistudio.google.com/app/apikey';
      case 'openai': return 'https://platform.openai.com/api-keys';
      case 'claude': return 'https://console.anthropic.com/settings/keys';
      case 'deepseek': return 'https://platform.deepseek.com/api_keys';
      case 'vilao': return 'https://vilao.ai';
      case 'custom': return 'https://platform.openai.com/api-keys';
    }
  }

  getApiKeyPlaceholder(): string {
    switch (this.activeProvider()) {
      case 'gemini': return 'Nhập Google API Key: AIzaSy...';
      case 'openai': return 'Nhập OpenAI API Key: sk-proj-... hoặc sk-...';
      case 'claude': return 'Nhập Claude API Key: sk-ant-... hoặc sk-... (bên thứ 3)';
      case 'deepseek': return 'Nhập DeepSeek API Key: sk-...';
      case 'vilao': return 'Nhập Vilao API Key: sk-...';
      case 'custom': return 'Nhập Proxy API Key...';
    }
  }

  getEndpointPlaceholder(): string {
    switch (this.activeProvider()) {
      case 'gemini': return 'Mặc định: https://generativelanguage.googleapis.com';
      case 'openai': return 'https://api.openai.com/v1';
      case 'claude': return 'https://api.anthropic.com/v1 (hoặc https://openrouter.ai/api/v1 / URL proxy)';
      case 'deepseek': return 'https://api.deepseek.com/v1';
      case 'vilao': return 'https://api.vilao.ai/v1';
      case 'custom': return 'https://your-custom-proxy.com/v1';
    }
  }

  getModelPlaceholder(): string {
    switch (this.activeProvider()) {
      case 'gemini': return 'Mặc định: gemini-2.5-flash (hoặc gemini-2.5-pro)';
      case 'openai': return 'Mặc định: gpt-4.1-mini (hoặc gpt-4.1, gpt-4o-mini, gpt-4o, o4-mini)';
      case 'claude': return 'Mặc định: claude-sonnet-4-5 (hoặc claude-opus-4-1, anthropic/claude-sonnet-4.5)';
      case 'deepseek': return 'Mặc định: deepseek-chat (hoặc deepseek-reasoner)';
      case 'vilao': return 'Mặc định: gemini-3.6-flash-high';
      case 'custom': return 'Nhập tên mô hình proxy...';
    }
  }

  getModelSuggestions(): string[] {
    switch (this.activeProvider()) {
      case 'gemini':
        return ['gemini-2.5-flash', 'gemini-2.5-pro'];
      case 'openai':
        return ['gpt-4.1-mini', 'gpt-4.1', 'gpt-4o-mini', 'gpt-4o', 'o4-mini', 'o3-mini'];
      case 'claude':
        return this.isClaudeOpenAiGateway()
          ? ['anthropic/claude-sonnet-4.5', 'anthropic/claude-opus-4.1', 'anthropic/claude-3.7-sonnet', 'anthropic/claude-3.5-haiku']
          : ['claude-sonnet-4-5', 'claude-opus-4-1', 'claude-3-7-sonnet-20250219', 'claude-3-5-sonnet-20241022', 'claude-3-5-haiku-20241022'];
      case 'deepseek':
        return ['deepseek-chat', 'deepseek-reasoner'];
      case 'vilao':
        return ['gemini-3.6-flash-high', 'gemini-3.6-flash', 'gemini-2.5-flash', 'gpt-4o-mini'];
      case 'custom':
        return ['gpt-4o-mini', 'claude-sonnet-4-5', 'deepseek-chat', 'gemini-3.6-flash-high'];
    }
  }

  toggleShowKeyPlain() {
    this.showKeyPlain.update(v => !v);
  }

  async onTestConnection() {
    if (!this.tempApiKey.trim()) return;
    this.isTestingConnection.set(true);
    this.testResult.set(null);
    try {
      const res = await this.geminiService.testConnection(
        this.tempApiKey,
        this.tempBaseUrl,
        this.tempCustomModel
      );
      this.testResult.set(res);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.testResult.set({ success: false, message: `Lỗi: ${msg}` });
    } finally {
      this.isTestingConnection.set(false);
    }
  }

  onSaveApiKey() {
    this.save.emit({
      apiKey: this.tempApiKey,
      baseUrl: this.tempBaseUrl,
      customModel: this.tempCustomModel
    });
  }

  onClearApiKey() {
    this.tempApiKey = '';
    this.tempBaseUrl = '';
    this.tempCustomModel = '';
    this.testResult.set(null);
    this.clear.emit();
  }
}


