import { Component, ChangeDetectionStrategy, Input, Output, EventEmitter, OnChanges, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, X, ShieldCheck, LogOut, Loader2, FileText, CheckCircle2, User as UserIcon } from 'lucide-angular';
import { CloudTranslationRecord, UserProfileRecord } from './auth.service';

@Component({
  selector: 'app-auth-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      (click)="onBackdropClick($event)"
      (keydown.escape)="closeModal.emit()"
      tabindex="-1"
    >
      <div class="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden">
        <!-- Header -->
        <div class="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-[#F6F5F1]">
          <div>
            <h2 id="auth-modal-title" class="text-base font-bold text-slate-900">
              {{ isAuthenticated ? 'Tài khoản của bạn' : 'Đăng nhập / Tạo tài khoản' }}
            </h2>
            <p class="text-xs text-slate-500 mt-0.5">
              {{ isAuthenticated ? 'Quản lý hồ sơ và lịch sử lượt dịch' : 'Truy cập đầy đủ tính năng dịch PDF AI' }}
            </p>
          </div>
          <button
            type="button"
            (click)="closeModal.emit()"
            class="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition-colors cursor-pointer"
            aria-label="Đóng cửa sổ tài khoản"
          >
            <lucide-icon [img]="X" class="w-4 h-4" aria-hidden="true"></lucide-icon>
          </button>
        </div>

        <!-- Body -->
        <div class="p-6 space-y-5">
          @if (!isAuthenticated) {
            @if (reasonMessage) {
              <div class="rounded-xl bg-indigo-50 border border-indigo-200/80 px-3.5 py-2.5 text-xs text-indigo-800 leading-relaxed">
                {{ reasonMessage }}
              </div>
            }

            <div class="space-y-2.5 text-sm text-slate-600 leading-relaxed">
              <p class="font-medium text-slate-800">
                Tạo tài khoản miễn phí trong 1 chạm với Google để bắt đầu:
              </p>
              <ul class="space-y-2 text-xs text-slate-600">
                <li class="flex items-start gap-2">
                  <lucide-icon [img]="CheckCircle2" class="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true"></lucide-icon>
                  <span><strong>Dịch không giới hạn số trang</strong> sau khi đăng nhập (khách chưa đăng nhập tối đa 3 trang).</span>
                </li>
                <li class="flex items-start gap-2">
                  <lucide-icon [img]="CheckCircle2" class="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true"></lucide-icon>
                  <span>Dịch PDF/HTML Y khoa & Khoa học giữ nguyên bố cục tọa độ chính xác.</span>
                </li>
                <li class="flex items-start gap-2">
                  <lucide-icon [img]="ShieldCheck" class="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" aria-hidden="true"></lucide-icon>
                  <span>Lưu số lượt dịch và danh sách tài liệu đã xử lý riêng cho tài khoản của bạn.</span>
                </li>
              </ul>
            </div>

            @if (authError) {
              <div class="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700 leading-relaxed">
                {{ authError }}
              </div>
            }

            <button
              type="button"
              [disabled]="isSigningIn"
              (click)="signInWithGoogle.emit()"
              class="w-full flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm shadow-sm transition-colors cursor-pointer"
            >
              @if (isSigningIn) {
                <lucide-icon [img]="Loader2" class="w-4 h-4 animate-spin" aria-hidden="true"></lucide-icon>
                <span>Đang mở đăng nhập Google...</span>
              } @else {
                <span class="w-5 h-5 rounded-full bg-white flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 24 24" class="w-3.5 h-3.5" aria-hidden="true">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                </span>
                <span>Tiếp tục với Google</span>
              }
            </button>

            <p class="text-[11px] text-center text-slate-400">
              Hệ thống tự động tạo tài khoản mới nếu đây là lần đầu bạn đăng nhập.
            </p>
          } @else {
            <!-- Signed-in profile -->
            <div class="flex items-center gap-3.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              @if (profile?.photoURL) {
                <img
                  [src]="profile!.photoURL"
                  [alt]="profile!.displayName || 'Ảnh đại diện'"
                  class="w-12 h-12 rounded-full object-cover border border-slate-200 shrink-0"
                  referrerpolicy="no-referrer"
                />
              } @else {
                <div class="w-12 h-12 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                  <lucide-icon [img]="UserIcon" class="w-5 h-5" aria-hidden="true"></lucide-icon>
                </div>
              }
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2">
                  <p class="text-sm font-bold text-slate-900 truncate">
                    {{ profile?.displayName || displayName }}
                  </p>
                  <span class="px-2 py-0.5 text-[10px] font-semibold rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                    Thành viên
                  </span>
                </div>
                @if (email) {
                  <p class="text-xs text-slate-500 truncate mt-0.5">{{ email }}</p>
                }
              </div>
              <div class="text-right shrink-0 pl-2 border-l border-slate-200">
                <p class="text-lg font-bold text-indigo-600 leading-none">
                  {{ profile?.translationCount ?? 0 }}
                </p>
                <p class="text-[10px] text-slate-500 mt-1">Lượt dịch</p>
              </div>
            </div>

            <!-- Edit display name -->
            <form (ngSubmit)="onSaveName()" class="space-y-1.5">
              <label for="account-display-name" class="block text-xs font-semibold text-slate-700">
                Tên hiển thị
              </label>
              <div class="flex items-center gap-2">
                <input
                  id="account-display-name"
                  name="displayName"
                  type="text"
                  maxlength="120"
                  [ngModel]="editedName()"
                  (ngModelChange)="onNameInputChange($event)"
                  class="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Nhập tên của bạn"
                />
                <button
                  type="submit"
                  [disabled]="isSavingProfile || !editedName().trim()"
                  class="px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white transition-colors cursor-pointer shrink-0"
                >
                  {{ isSavingProfile ? 'Đang lưu...' : 'Lưu' }}
                </button>
              </div>
            </form>

            @if (authError) {
              <div class="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700 leading-relaxed">
                {{ authError }}
              </div>
            }

            <!-- Recent cloud translation logs -->
            <div class="space-y-2">
              <h3 class="text-xs font-semibold text-slate-700">
                Hoạt động dịch gần đây
              </h3>
              @if (recentTranslations.length === 0) {
                <p class="text-xs text-slate-500 bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-3">
                  Chưa có lượt dịch nào được ghi nhận cho tài khoản này.
                </p>
              } @else {
                <ul class="divide-y divide-slate-100 border border-slate-200 rounded-xl max-h-44 overflow-y-auto">
                  @for (item of recentTranslations.slice(0, 5); track item.id) {
                    <li class="px-3.5 py-2.5 flex items-center gap-2.5">
                      <lucide-icon [img]="FileText" class="w-4 h-4 text-indigo-500 shrink-0" aria-hidden="true"></lucide-icon>
                      <div class="min-w-0 flex-1">
                        <p class="text-xs font-medium text-slate-800 truncate">{{ item.title || item.fileName }}</p>
                        <p class="text-[11px] text-slate-400">
                          {{ item.pageCount }} trang · {{ formatDate(item.createdAtMs) }}
                        </p>
                      </div>
                    </li>
                  }
                </ul>
              }
            </div>

            <div class="pt-2 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                (click)="signOutUser.emit()"
                class="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
              >
                <lucide-icon [img]="LogOut" class="w-3.5 h-3.5" aria-hidden="true"></lucide-icon>
                <span>Đăng xuất</span>
              </button>
              <button
                type="button"
                (click)="closeModal.emit()"
                class="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class AuthModalComponent implements OnChanges {
  readonly X = X;
  readonly ShieldCheck = ShieldCheck;
  readonly LogOut = LogOut;
  readonly Loader2 = Loader2;
  readonly FileText = FileText;
  readonly CheckCircle2 = CheckCircle2;
  readonly UserIcon = UserIcon;

  @Input() isAuthenticated = false;
  @Input() profile: UserProfileRecord | null = null;
  @Input() displayName = '';
  @Input() email = '';
  @Input() reasonMessage: string | null = null;
  @Input() authError: string | null = null;
  @Input() isSigningIn = false;
  @Input() isSavingProfile = false;
  @Input() recentTranslations: CloudTranslationRecord[] = [];

  @Output() signInWithGoogle = new EventEmitter<void>();
  @Output() signOutUser = new EventEmitter<void>();
  @Output() saveDisplayName = new EventEmitter<string>();
  @Output() closeModal = new EventEmitter<void>();

  editedName = signal<string>('');
  private nameDirty = false;

  ngOnChanges() {
    if (!this.nameDirty) {
      const next = this.profile?.displayName || this.displayName || '';
      if (next) {
        this.editedName.set(next);
      }
    }
  }

  onNameInputChange(value: string) {
    this.nameDirty = true;
    this.editedName.set(value);
  }

  onBackdropClick(event: MouseEvent) {
    if (event.target === event.currentTarget) {
      this.closeModal.emit();
    }
  }

  onSaveName() {
    const trimmed = this.editedName().trim();
    if (!trimmed) return;
    this.saveDisplayName.emit(trimmed);
  }

  formatDate(ms: number): string {
    try {
      return new Intl.DateTimeFormat('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(ms));
    } catch {
      return '';
    }
  }
}
