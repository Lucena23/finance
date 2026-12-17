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
exports.BalanceController = void 0;
const common_1 = require("@nestjs/common");
const current_user_decorator_1 = require("../common/decorators/current-user.decorator");
const family_scope_decorator_1 = require("../common/decorators/family-scope.decorator");
const plan_constants_1 = require("../plan/plan.constants");
const plan_decorators_1 = require("../plan/plan.decorators");
const adjust_balance_dto_1 = require("./dto/adjust-balance.dto");
const confirm_rollover_dto_1 = require("./dto/confirm-rollover.dto");
const query_balance_dto_1 = require("./dto/query-balance.dto");
const query_horizon_dto_1 = require("./dto/query-horizon.dto");
const balance_service_1 = require("./balance.service");
let BalanceController = class BalanceController {
    constructor(balanceService) {
        this.balanceService = balanceService;
    }
    getSummary(scope, query) {
        return this.balanceService.getSummary(scope.familyAccountId, query);
    }
    adjustBalance(scope, user, dto) {
        return this.balanceService.adjustBalance(scope.familyAccountId, user.userId, user.role, dto);
    }
    confirmRollover(scope, user, dto) {
        return this.balanceService.confirmRollover(scope.familyAccountId, user.userId, user.role, dto);
    }
    getHorizon(scope, query) {
        return this.balanceService.getHorizon(scope.familyAccountId, query);
    }
};
exports.BalanceController = BalanceController;
__decorate([
    (0, common_1.Get)('summary'),
    __param(0, (0, family_scope_decorator_1.FamilyScopeParam)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, query_balance_dto_1.QueryBalanceDto]),
    __metadata("design:returntype", Promise)
], BalanceController.prototype, "getSummary", null);
__decorate([
    (0, plan_decorators_1.MemberWriteRequiresPlan)(),
    (0, common_1.Post)('adjust'),
    __param(0, (0, family_scope_decorator_1.FamilyScopeParam)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, adjust_balance_dto_1.AdjustBalanceDto]),
    __metadata("design:returntype", Promise)
], BalanceController.prototype, "adjustBalance", null);
__decorate([
    (0, plan_decorators_1.MemberWriteRequiresPlan)(),
    (0, common_1.Post)('rollover'),
    __param(0, (0, family_scope_decorator_1.FamilyScopeParam)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, confirm_rollover_dto_1.ConfirmRolloverDto]),
    __metadata("design:returntype", Promise)
], BalanceController.prototype, "confirmRollover", null);
__decorate([
    (0, plan_decorators_1.RequiresPremium)(plan_constants_1.PremiumFeature.BALANCE_HORIZON),
    (0, common_1.Get)('horizon'),
    __param(0, (0, family_scope_decorator_1.FamilyScopeParam)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, query_horizon_dto_1.QueryHorizonDto]),
    __metadata("design:returntype", Promise)
], BalanceController.prototype, "getHorizon", null);
exports.BalanceController = BalanceController = __decorate([
    (0, common_1.Controller)('balance'),
    __metadata("design:paramtypes", [balance_service_1.BalanceService])
], BalanceController);
//# sourceMappingURL=balance.controller.js.map