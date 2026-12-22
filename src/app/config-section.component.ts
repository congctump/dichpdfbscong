import { Component, ChangeDetectionStrategy, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { LucideAngularModule, Settings, AlertCircle, ArrowDown, Loader2, Play } from 'lucide-angular';
import { TranslationMode } from './app';
import { IntegratedOutputMode } from './pdf-layout.types';

@Component({
  selector: 'app-config-section',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="bg-white rounded-2xl ring-1 ring-slate-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative transition-opacity duration-300"
             [class.opacity-50]="isProcessing" 
             [class.pointer-events-none]="isProcessing">
      <div class="p-5 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3 rounded-t-2xl">
        <h2 class="text-sm font-semibold text-slate-900 uppercase tracking-wider">2. Phong cách dịch</h2>
        <div class="flex items-center gap-3 ml-auto">
          <button (click)="openSettings.emit()" class="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer" title="Thay đổi phong cách mặc định">
            <lucide-icon [img]="Settings" class="w-4.5 h-4.5" aria-hidden="true"></lucide-icon>
          </button>
        </div>
      </div>
      <div class="p-6 space-y-5">
        
        <!-- Mode Selection -->
        <div class="space-y-3">
          <fieldset class="space-y-2">
            <legend class="sr-only">Chọn phong cách dịch</legend>

            <!-- Unified Flagship Mode: Medical & Scientific + /translate PDF Layout-Preserving -->
            <div class="border rounded-xl transition-colors"
                 [class.cursor-pointer]="!isHtmlUploaded"
                 [class.cursor-not-allowed]="isHtmlUploaded"
                 [class.opacity-50]="isHtmlUploaded"
                 [class.bg-slate-50]="isHtmlUploaded"
                 [class.hover:bg-slate-50]="!isHtmlUploaded && modeControl.value !== 'pdf_layout'"
                 [class.border-indigo-600]="modeControl.value === 'pdf_layout'"
                 [class.bg-indigo-50]="modeControl.value === 'pdf_layout'">
              <label class="flex items-start gap-3 p-3"
                     [class.cursor-pointer]="!isHtmlUploaded"
                     [class.cursor-not-allowed]="isHtmlUploaded">
                <input type="radio" name="mode" value="pdf_layout" [formControl]="modeControl" [attr.disabled]="isHtmlUploaded ? true : null" class="mt-1 text-indigo-600 focus:ring-indigo-600 disabled:opacity-50" aria-describedby="desc-integrated-translate">
                <div class="min-w-0 flex-1">
                  <div class="text-sm font-semibold text-slate-900 flex flex-wrap items-center gap-1.5">
                    <span>Y Khoa &amp; Khoa học · Dàn trang PDF</span>
                    <span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                      Chuẩn Y Khoa
                    </span>
                    <span class="inline-flex items-center px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold bg-slate-900 text-white">
                      /translate
                    </span>
                  </div>
                  <div id="desc-integrated-translate" class="text-xs text-slate-600 mt-1 leading-relaxed">
                    Tích hợp thuật ngữ Y Dược (Bộ Y tế, WHO, ICD-10/11) với quy trình 7 bước <strong>/translate</strong>: khóa Glossary, giữ 100% ảnh/sơ đồ/vector gốc và xuất <strong>PDF giữ định dạng + Bản đọc HTML biên tập</strong>.
                  </div>
                  @if (isHtmlUploaded) {
                    <div class="text-[11px] font-medium text-amber-600 mt-1 flex items-center gap-1"><lucide-icon [img]="AlertCircle" class="w-3.5 h-3.5"></lucide-icon> Chỉ hỗ trợ file PDF</div>
                  }
                </div>
              </label>

              @if (modeControl.value === 'pdf_layout' && !isHtmlUploaded) {
                <div class="px-3 pb-3 pt-1 ml-6 border-t border-indigo-200/70 space-y-1.5">
                  <div class="text-[11px] font-semibold text-indigo-900">Đầu ra tích hợp:</div>
                  <div class="grid grid-cols-3 gap-1 bg-white/90 p-1 rounded-lg border border-indigo-200/80">
                    <button
                      type="button"
                      (click)="integratedOutputModeChange.emit('both')"
                      class="px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      [class.bg-indigo-600]="integratedOutputMode === 'both'"
                      [class.text-white]="integratedOutputMode === 'both'"
                      [class.text-slate-700]="integratedOutputMode !== 'both'"
                      [class.hover:bg-slate-100]="integratedOutputMode !== 'both'"
                      title="Xuất đồng thời PDF giữ định dạng gốc và Bản đọc HTML Chuẩn Y Khoa dùng chung Glossary"
                    >
                      PDF + HTML
                    </button>
                    <button
                      type="button"
                      (click)="integratedOutputModeChange.emit('pdf')"
                      class="px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      [class.bg-indigo-600]="integratedOutputMode === 'pdf'"
                      [class.text-white]="integratedOutputMode === 'pdf'"
                      [class.text-slate-700]="integratedOutputMode !== 'pdf'"
                      [class.hover:bg-slate-100]="integratedOutputMode !== 'pdf'"
                      title="Chỉ xuất PDF giữ nguyên định dạng có text layer tìm kiếm/sao chép"
                    >
                      Chỉ PDF
                    </button>
                    <button
                      type="button"
                      (click)="integratedOutputModeChange.emit('html')"
                      class="px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      [class.bg-indigo-600]="integratedOutputMode === 'html'"
                      [class.text-white]="integratedOutputMode === 'html'"
                      [class.text-slate-700]="integratedOutputMode !== 'html'"
                      [class.hover:bg-slate-100]="integratedOutputMode !== 'html'"
                      title="Chỉ xuất Bản đọc HTML Chuẩn Y Khoa & Khoa học"
                    >
                      Chỉ HTML
                    </button>
                  </div>
                </div>
              }
            </div>
          </fieldset>
        </div>

        <!-- Action Button -->
        <button 
          (click)="processFile.emit()"
          [disabled]="!canProcess || (modeControl.value !== 'pdf_layout' && modeControl.value !== 'translated_pdf_to_html' && modeControl.value !== 'beautify_translated_pdf' && hasResultHtml) || (modeControl.value === 'pdf_layout' && integratedOutputMode === 'html' && !hasLayoutProject && hasResultHtml)"
          class="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed cursor-pointer text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 whitespace-nowrap"
        >
          @if (isProcessing) {
            <lucide-icon [img]="Loader2" class="w-5 h-5 animate-spin" aria-hidden="true"></lucide-icon>
            <span>Đang xử lý...</span>
          } @else {
            <lucide-icon [img]="Play" class="w-5 h-5" aria-hidden="true"></lucide-icon>
            <span>{{ actionButtonLabel() }}</span>
          }
        </button>

        @if (isProcessing) {
          <p class="text-center text-sm text-indigo-600 font-medium" aria-live="polite">
            {{ progressMessage }}
          </p>
        }
      </div>
    </section>
  `
})
export class ConfigSectionComponent {
  readonly Settings = Settings;
  readonly AlertCircle = AlertCircle;
  readonly ArrowDown = ArrowDown;
  readonly Loader2 = Loader2;
  readonly Play = Play;

  @Input() modeControl!: FormControl<TranslationMode>;
  @Input() useGoogleSearchControl!: FormControl<boolean>;
  @Input() integratedOutputMode: IntegratedOutputMode = 'both';
  @Input() useAiBeautifyPdfToHtml = true;
  @Input() pdfBeautifyStrategy: 'preserve_layout' | 'clean_editorial' = 'preserve_layout';
  @Input() hasUserApiKey = false;
  @Input() hasLayoutProject = false;
  @Input() isHtmlUploaded = false;
  @Input() isPdfUploaded = false;
  @Input() isTwoPhaseMode = false;
  @Input() isProcessing = false;
  @Input() canProcess = false;
  @Input() hasResultHtml = false;
  @Input() progressMessage = '';

  @Output() openSettings = new EventEmitter<void>();
  @Output() processFile = new EventEmitter<void>();
  @Output() integratedOutputModeChange = new EventEmitter<IntegratedOutputMode>();
  @Output() useAiBeautifyPdfToHtmlChange = new EventEmitter<boolean>();
  @Output() pdfBeautifyStrategyChange = new EventEmitter<'preserve_layout' | 'clean_editorial'>();

  onToggleAiPdfToHtml(ev: Event) {
    const checked = (ev.target as HTMLInputElement).checked;
    this.useAiBeautifyPdfToHtmlChange.emit(checked);
  }

  selectTwoPhaseMode() {
    if (!this.isTwoPhaseMode) {
      this.modeControl.setValue(this.isHtmlUploaded ? 'phase2' : 'phase1');
    }
  }

  actionButtonLabel(): string {
    if (this.modeControl?.value === 'beautify_translated_pdf') {
      return this.pdfBeautifyStrategy === 'clean_editorial'
        ? 'Tạo PDF Sạch A4 bằng AI'
        : 'Làm đẹp PDF đã dịch (AI)';
    }
    if (this.modeControl?.value === 'translated_pdf_to_html') {
      return this.useAiBeautifyPdfToHtml && this.hasUserApiKey
        ? 'Chuyển PDF → HTML đẹp (AI)'
        : 'Chuyển PDF sang HTML đẹp';
    }
    if (this.modeControl?.value !== 'pdf_layout') {
      return 'Bắt đầu ngay';
    }
    if (!this.hasLayoutProject) {
      return this.integratedOutputMode === 'html'
        ? 'Dịch HTML Y Khoa ngay'
        : 'Bước 1–2: Kiểm kê & Glossary Y Khoa';
    }
    if (this.integratedOutputMode === 'both') {
      return 'Dịch & Xuất PDF + HTML';
    }
    if (this.integratedOutputMode === 'pdf') {
      return 'Dịch & Dàn trang PDF';
    }
    return 'Dựng HTML Y Khoa theo Glossary';
  }
}
