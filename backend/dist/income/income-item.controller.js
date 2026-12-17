"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.IncomeItemController = void 0;
const common_1 = require("@nestjs/common");
const current_user_decorator_1 = require("../common/decorators/current-user.decorator");
const family_scope_decorator_1 = require("../common/decorators/family-scope.decorator");
const plan_decorators_1 = require("../plan/plan.decorators");
const query_income_items_dto_1 = require("./dto/query-income-items.dto");
const receive_income_item_dto_1 = require("./dto/receive-income-item.dto");
const skip_income_item_dto_1 = require("./dto/skip-income-item.dto");
const update_income_item_dto_1 = require("./dto/update-income-item.dto");
const income_service_1 = require("./income.service");
let IncomeItemController = class IncomeItemController {
    constructor(incomeService) {
        this.incomeService = incomeService;
    }
    getMonthItems(scope, query) {
        return this.incomeService.getMonthItems(scope.familyAccountId, query);
    }
    receive(scope, user, id, dto) {
        return this.incomeService.receive(scope.familyAccountId, id, user.userId, dto, user.role);
    }
    undoReceive(scope, user, id) {
        return this.incomeService.undoReceive(scope.familyAccountId, id, user.role);
    }
    skip(scope, user, id, dto) {
        return this.incomeService.skipItem(scope.familyAccountId, id, user.userId, dto.reason, user.role);
    }
    restoreSkipped(scope, user, id) {
        return this.incomeService.restoreSkippedItem(scope.familyAccountId, id, user.role);
    }
    updateItem(scope, user, id, dto) {
        return this.incomeService.updateItem(scope.familyAccountId, id, dto, user.role);
    }
};
exports.IncomeItemController = IncomeItemController;
__decorate([
    (0, common_1.Get)('month'),
    __param(0, (0, family_scope_decorator_1.FamilyScopeParam)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, query_income_items_dto_1.QueryIncomeItemsDto]),
    __metadata("design:returntype", Promise)
], IncomeItemController.prototype, "getMonthItems", null);
__decorate([
    (0, plan_decorators_1.MemberWriteRequiresPlan)(),
    (0, common_1.Patch)(':id/receive'),
    __param(0, (0, family_scope_decorator_1.FamilyScopeParam)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String, receive_income_item_dto_1.ReceiveIncomeItemDto]),
    __metadata("design:returntype", Promise)
], IncomeItemController.prototype, "receive", null);
__decorate([
    (0, plan_decorators_1.MemberWriteRequiresPlan)(),
    (0, common_1.Patch)(':id/undo-receive'),
    __param(0, (0, family_scope_decorator_1.FamilyScopeParam)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String]),
    __metadata("design:returntype", Promise)
], IncomeItemController.prototype, "undoReceive", null);
__decorate([
    (0, plan_decorators_1.MemberWriteRequiresPlan)(),
    (0, common_1.Patch)(':id/skip'),
    __param(0, (0, family_scope_decorator_1.FamilyScopeParam)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String, skip_income_item_dto_1.SkipIncomeItemDto]),
    __metadata("design:returntype", Promise)
], IncomeItemController.prototype, "skip", null);
__decorate([
    (0, plan_decorators_1.MemberWriteRequiresPlan)(),
    (0, common_1.Patch)(':id/restore'),
    __param(0, (0, family_scope_decorator_1.FamilyScopeParam)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String]),
    __metadata("design:returntype", Promise)
], IncomeItemController.prototype, "restoreSkipped", null);
__decorate([
    (0, plan_decorators_1.MemberWriteRequiresPlan)(),
    (0, common_1.Patch)(':id'),
    __param(0, (0, family_scope_decorator_1.FamilyScopeParam)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String, update_income_item_dto_1.UpdateIncomeItemDto]),
    __metadata("design:returntype", Promise)
], IncomeItemController.prototype, "updateItem", null);
exports.IncomeItemController = IncomeItemController = __decorate([
    (0, common_1.Controller)('income-items'),
    __metadata("design:paramtypes", [income_service_1.IncomeService])
], IncomeItemController);
//# sourceMappingURL=income-item.controller.js.map