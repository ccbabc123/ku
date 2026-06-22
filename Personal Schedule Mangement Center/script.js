class ScheduleManager {
    constructor() {
        this.today = new Date();
        this.currentDate = new Date();
        this.currentView = 'month';
        this.selectedDate = null;
        this.schedules = this.loadSchedules();
        
        this.initElements();
        this.bindEvents();
        this.initNotification();
        this.renderCalendar();
        this.renderTodaySchedule();
        this.checkReminders();
        setInterval(() => this.checkReminders(), 60000);
    }

    initElements() {
        this.elements = {
            prevBtn: document.getElementById('prev-btn'),
            nextBtn: document.getElementById('next-btn'),
            currentDateEl: document.getElementById('current-date'),
            monthViewBtn: document.getElementById('month-view'),
            weekViewBtn: document.getElementById('week-view'),
            calendarGrid: document.getElementById('calendar-grid'),
            modal: document.getElementById('modal'),
            closeBtn: document.querySelector('.close'),
            form: document.getElementById('schedule-form'),
            scheduleId: document.getElementById('schedule-id'),
            title: document.getElementById('title'),
            date: document.getElementById('date'),
            startTime: document.getElementById('start-time'),
            endTime: document.getElementById('end-time'),
            repeat: document.getElementById('repeat'),
            remark: document.getElementById('remark'),
            reminder: document.getElementById('reminder'),
            deleteBtn: document.getElementById('delete-btn'),
            searchInput: document.getElementById('search-input'),
            exportBtn: document.getElementById('export-btn'),
            todaySchedule: document.getElementById('today-schedule'),
            modalTitle: document.getElementById('modal-title')
        };
    }

    bindEvents() {
        this.elements.prevBtn.addEventListener('click', () => this.changeMonth(-1));
        this.elements.nextBtn.addEventListener('click', () => this.changeMonth(1));
        this.elements.monthViewBtn.addEventListener('click', () => this.switchView('month'));
        this.elements.weekViewBtn.addEventListener('click', () => this.switchView('week'));
        this.elements.closeBtn.addEventListener('click', () => this.closeModal());
        this.elements.form.addEventListener('submit', (e) => this.handleFormSubmit(e));
        this.elements.deleteBtn.addEventListener('click', () => this.deleteSchedule());
        this.elements.searchInput.addEventListener('input', (e) => this.searchSchedules(e.target.value));
        this.elements.exportBtn.addEventListener('click', () => this.exportToExcel());
        this.elements.modal.addEventListener('click', (e) => {
            if (e.target === this.elements.modal) this.closeModal();
        });
    }

    initNotification() {
        if ('Notification' in window && Notification.permission !== 'denied') {
            Notification.requestPermission();
        }
    }

    loadSchedules() {
        const data = localStorage.getItem('schedules');
        return data ? JSON.parse(data) : [];
    }

    saveSchedules() {
        localStorage.setItem('schedules', JSON.stringify(this.schedules));
    }

    changeMonth(delta) {
        if (this.currentView === 'month') {
            this.currentDate.setMonth(this.currentDate.getMonth() + delta);
        } else {
            this.currentDate.setDate(this.currentDate.getDate() + delta * 7);
        }
        this.renderCalendar();
    }

    switchView(view) {
        this.currentView = view;
        this.elements.monthViewBtn.classList.toggle('active', view === 'month');
        this.elements.weekViewBtn.classList.toggle('active', view === 'week');
        this.renderCalendar();
    }

    renderCalendar() {
        this.elements.currentDateEl.textContent = this.getDateTitle();
        
        const headerRow = this.createHeaderRow();
        const cells = this.currentView === 'month' ? this.createMonthCells() : this.createWeekCells();
        
        this.elements.calendarGrid.innerHTML = headerRow + cells;
    }

    getDateTitle() {
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        
        if (this.currentView === 'month') {
            return `${year}年${month + 1}月`;
        } else {
            const startDate = this.getWeekStart(this.currentDate);
            const endDate = new Date(startDate);
            endDate.setDate(endDate.getDate() + 6);
            return `${year}年${month + 1}月${startDate.getDate()}日 - ${endDate.getDate()}日`;
        }
    }

    getWeekStart(date) {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        return new Date(d.setDate(diff));
    }

    createHeaderRow() {
        const days = ['一', '二', '三', '四', '五', '六', '日'];
        return `<div class="calendar-header-row">${days.map(day => `<div class="day-header">${day}</div>`).join('')}</div>`;
    }

    createMonthCells() {
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        const firstDay = new Date(year, month, 1).getDay();
        const lastDay = new Date(year, month + 1, 0).getDate();
        
        let html = '';
        const startDay = firstDay === 0 ? 6 : firstDay - 1;
        
        const prevMonthLastDay = new Date(year, month, 0).getDate();
        for (let i = startDay - 1; i >= 0; i--) {
            const date = prevMonthLastDay - i;
            const dateStr = this.formatDate(new Date(year, month - 1, date));
            html += this.createCell(date, dateStr, true);
        }
        
        for (let day = 1; day <= lastDay; day++) {
            const dateObj = new Date(year, month, day);
            const dateStr = this.formatDate(dateObj);
            html += this.createCell(day, dateStr, false);
        }
        
        const remainingCells = 42 - (startDay + lastDay);
        for (let day = 1; day <= remainingCells; day++) {
            const dateStr = this.formatDate(new Date(year, month + 1, day));
            html += this.createCell(day, dateStr, true);
        }
        
        return html;
    }

    createWeekCells() {
        const weekStart = this.getWeekStart(this.currentDate);
        let html = '';
        
        for (let i = 0; i < 7; i++) {
            const dateObj = new Date(weekStart);
            dateObj.setDate(dateObj.getDate() + i);
            const day = dateObj.getDate();
            const dateStr = this.formatDate(dateObj);
            html += this.createCell(day, dateStr, false);
        }
        
        return html;
    }

    createCell(day, dateStr, isOtherMonth) {
        const todayStr = this.formatDate(this.today);
        const isToday = dateStr === todayStr;
        const isPast = this.isPastDate(dateStr);
        const hasSchedule = this.hasScheduleOnDate(dateStr);
        const scheduleDots = this.getScheduleDots(dateStr);
        
        let classes = 'calendar-cell';
        if (isOtherMonth) classes += ' other-month';
        if (isToday) classes += ' today';
        if (isPast) classes += ' past';
        if (hasSchedule) classes += ' has-schedule';
        if (this.selectedDate === dateStr) classes += ' selected';
        
        return `
            <div class="${classes}" data-date="${dateStr}">
                <div class="cell-day">${day}</div>
                ${scheduleDots}
            </div>
        `;
    }

    getScheduleDots(dateStr) {
        const daySchedules = this.schedules.filter(s => this.getScheduleDate(s) === dateStr);
        const colors = { '工作': '#4a69bd', '学习': '#6ab04c', '生活': '#f9ca24', '其他': '#95a5a6' };
        
        return daySchedules.slice(0, 4).map(s => 
            `<div class="schedule-dot" style="background-color: ${colors[s.category]}"></div>`
        ).join('');
    }

    hasScheduleOnDate(dateStr) {
        return this.schedules.some(s => this.getScheduleDate(s) === dateStr);
    }

    isPastDate(dateStr) {
        const todayStr = this.formatDate(this.today);
        return dateStr < todayStr;
    }

    formatDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    getScheduleDate(schedule) {
        if (schedule.repeat === 'none') {
            return schedule.date;
        }
        
        const today = this.today;
        const todayStr = this.formatDate(today);
        const startDate = new Date(schedule.date);
        
        switch (schedule.repeat) {
            case 'daily':
                return todayStr;
            case 'weekly':
                const dayDiff = (today.getDay() - startDate.getDay() + 7) % 7;
                const weekDate = new Date(today);
                weekDate.setDate(today.getDate() - dayDiff);
                return this.formatDate(weekDate);
            case 'monthly':
                const monthDate = new Date(today.getFullYear(), today.getMonth(), startDate.getDate());
                return this.formatDate(monthDate);
            default:
                return schedule.date;
        }
    }

    renderTodaySchedule() {
        const todayStr = this.formatDate(this.today);
        const todaySchedules = this.schedules.filter(s => {
            const sDate = this.getScheduleDate(s);
            return sDate === todayStr;
        });
        
        todaySchedules.sort((a, b) => a.startTime.localeCompare(b.startTime));
        
        if (todaySchedules.length === 0) {
            this.elements.todaySchedule.innerHTML = '<div style="text-align: center; color: #999; padding: 2rem;">今日暂无日程</div>';
            return;
        }
        
        const colors = { '工作': '#4a69bd', '学习': '#6ab04c', '生活': '#f9ca24', '其他': '#95a5a6' };
        
        this.elements.todaySchedule.innerHTML = todaySchedules.map(s => {
            const isPast = this.isSchedulePast(s);
            return `
                <div class="schedule-item category-${s.category.toLowerCase()} ${isPast ? 'past' : ''}" data-id="${s.id}">
                    <div class="title">${s.title}</div>
                    <div class="time">${s.startTime} - ${s.endTime}</div>
                    <div class="category" style="background-color: ${colors[s.category]}; color: white;">${s.category}</div>
                </div>
            `;
        }).join('');
        
        document.querySelectorAll('.schedule-item').forEach(el => {
            el.addEventListener('click', () => {
                const id = el.dataset.id;
                this.editSchedule(id);
            });
        });
    }

    isSchedulePast(schedule) {
        const now = new Date();
        const date = this.getScheduleDate(schedule);
        const [year, month, day] = date.split('-');
        const scheduleDate = new Date(year, month - 1, day);
        
        if (scheduleDate < this.today) return true;
        if (scheduleDate.toDateString() === this.today.toDateString()) {
            const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
            return nowTime > schedule.endTime;
        }
        return false;
    }

    openModal(date = null) {
        this.elements.modal.classList.add('show');
        this.elements.form.reset();
        this.elements.scheduleId.value = '';
        this.elements.modalTitle.textContent = '新增日程';
        this.elements.deleteBtn.style.display = 'none';
        
        if (date) {
            this.elements.date.value = date;
        } else {
            this.elements.date.value = this.selectedDate || this.formatDate(this.today);
        }
        
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        this.elements.startTime.value = `${hours}:${minutes}`;
        
        const endHours = String(Math.min(now.getHours() + 1, 23)).padStart(2, '0');
        this.elements.endTime.value = `${endHours}:${minutes}`;
    }

    closeModal() {
        this.elements.modal.classList.remove('show');
        this.elements.form.reset();
    }

    handleFormSubmit(e) {
        e.preventDefault();
        
        const schedule = {
            id: this.elements.scheduleId.value || Date.now().toString(),
            title: this.elements.title.value,
            date: this.elements.date.value,
            startTime: this.elements.startTime.value,
            endTime: this.elements.endTime.value,
            category: document.querySelector('input[name="category"]:checked').value,
            repeat: this.elements.repeat.value,
            remark: this.elements.remark.value,
            reminder: this.elements.reminder.checked
        };
        
        const index = this.schedules.findIndex(s => s.id === schedule.id);
        if (index >= 0) {
            this.schedules[index] = schedule;
        } else {
            this.schedules.push(schedule);
        }
        
        this.saveSchedules();
        this.closeModal();
        this.renderCalendar();
        this.renderTodaySchedule();
    }

    editSchedule(id) {
        const schedule = this.schedules.find(s => s.id === id);
        if (!schedule) return;
        
        this.elements.modal.classList.add('show');
        this.elements.modalTitle.textContent = '编辑日程';
        this.elements.deleteBtn.style.display = 'block';
        
        this.elements.scheduleId.value = schedule.id;
        this.elements.title.value = schedule.title;
        this.elements.date.value = schedule.date;
        this.elements.startTime.value = schedule.startTime;
        this.elements.endTime.value = schedule.endTime;
        this.elements.repeat.value = schedule.repeat;
        this.elements.remark.value = schedule.remark;
        this.elements.reminder.checked = schedule.reminder;
        
        document.querySelector(`input[name="category"][value="${schedule.category}"]`).checked = true;
    }

    deleteSchedule() {
        const id = this.elements.scheduleId.value;
        this.schedules = this.schedules.filter(s => s.id !== id);
        this.saveSchedules();
        this.closeModal();
        this.renderCalendar();
        this.renderTodaySchedule();
    }

    searchSchedules(keyword) {
        if (!keyword.trim()) {
            this.renderCalendar();
            return;
        }
        
        const filtered = this.schedules.filter(s => 
            s.title.toLowerCase().includes(keyword.toLowerCase()) ||
            s.remark.toLowerCase().includes(keyword.toLowerCase())
        );
        
        this.elements.calendarGrid.innerHTML = this.createHeaderRow() + 
            this.createMonthCellsWithFilter(filtered);
    }

    createMonthCellsWithFilter(filteredSchedules) {
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        const firstDay = new Date(year, month, 1).getDay();
        const lastDay = new Date(year, month + 1, 0).getDate();
        
        let html = '';
        const startDay = firstDay === 0 ? 6 : firstDay - 1;
        
        const prevMonthLastDay = new Date(year, month, 0).getDate();
        for (let i = startDay - 1; i >= 0; i--) {
            const date = prevMonthLastDay - i;
            const dateStr = this.formatDate(new Date(year, month - 1, date));
            html += this.createCell(date, dateStr, true);
        }
        
        for (let day = 1; day <= lastDay; day++) {
            const dateObj = new Date(year, month, day);
            const dateStr = this.formatDate(dateObj);
            const hasSchedule = filteredSchedules.some(s => this.getScheduleDate(s) === dateStr);
            let classes = 'calendar-cell';
            if (hasSchedule) classes += ' has-schedule';
            if (dateStr === this.formatDate(this.today)) classes += ' today';
            if (this.isPastDate(dateStr)) classes += ' past';
            
            html += `<div class="${classes}" data-date="${dateStr}">
                <div class="cell-day">${day}</div>
                ${hasSchedule ? '<div class="schedule-dots"><div class="schedule-dot" style="background-color: #4a69bd"></div></div>' : ''}
            </div>`;
        }
        
        const remainingCells = 42 - (startDay + lastDay);
        for (let day = 1; day <= remainingCells; day++) {
            const dateStr = this.formatDate(new Date(year, month + 1, day));
            html += `<div class="calendar-cell other-month" data-date="${dateStr}">
                <div class="cell-day">${day}</div>
            </div>`;
        }
        
        return html;
    }

    checkReminders() {
        if (!('Notification' in window) || Notification.permission !== 'granted') return;
        
        const now = new Date();
        const nowStr = this.formatDate(now);
        const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        
        this.schedules.forEach(schedule => {
            const sDate = this.getScheduleDate(schedule);
            if (sDate === nowStr && schedule.startTime === nowTime && schedule.reminder) {
                new Notification('日程提醒', {
                    body: `${schedule.title}\n${schedule.startTime} - ${schedule.endTime}`,
                    icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%234a69bd"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>'
                });
            }
        });
    }

    exportToExcel() {
        if (this.schedules.length === 0) {
            alert('暂无日程可导出');
            return;
        }
        
        const headers = ['标题', '日期', '开始时间', '结束时间', '分类', '重复周期', '备注', '提醒'];
        const repeatMap = { 'none': '无', 'daily': '每天', 'weekly': '每周', 'monthly': '每月' };
        
        let csv = headers.join('\t') + '\n';
        
        this.schedules.forEach(s => {
            const row = [
                `"${s.title}"`,
                s.date,
                s.startTime,
                s.endTime,
                s.category,
                repeatMap[s.repeat],
                `"${s.remark}"`,
                s.reminder ? '是' : '否'
            ];
            csv += row.join('\t') + '\n';
        });
        
        const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `日程_${this.formatDate(this.today)}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const manager = new ScheduleManager();
    
    document.addEventListener('click', (e) => {
        const cell = e.target.closest('.calendar-cell');
        if (cell) {
            const date = cell.dataset.date;
            manager.selectedDate = date;
            manager.openModal(date);
        }
    });
});