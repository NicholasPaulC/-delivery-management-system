'use strict';
class DeliveryScheduler {
    constructor(system) { this.system = system; }
    availableStaff(request) {
        return this.system.staff.filter(staff => staff.active && staff.availability.available &&
            !this.system.requests.some(job => job.id !== request.id && job.staffId === staff.id && ['assigned', 'picked_up'].includes(job.status)));
    }
    assign(request, staffId) {
        if (request.status !== 'accepted')
            throw Error('Customer must accept the quote before staff can be assigned.');
        const staff = this.availableStaff(request).find(s => s.id === staffId);
        if (!staff)
            throw Error('This staff member is not available. Select another available staff member.');
        request.staffId = staff.id;
        request.status = 'assigned';
    }
}
