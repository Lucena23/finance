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
exports.IncomeController = void 0;
const common_1 = require("@nestjs/common");
const current_user_decorator_1 = require("../common/decorators/current-user.decorator");
const family_scope_decorator_1 = require("../common/decorators/family-scope.decorator");
const plan_decorators_1 = require("../plan/plan.decorators");
const create_income_dto_1 = require("./dto/create-income.dto");
const query_incomes_dto_1 = require("./dto/query-incomes.dto");
const update_income_dto_1 = require("./dto/update-income.dto");
const income_service_1 = require("./income.service");
let IncomeController = class IncomeController {
    constructor(incomeService) {
        this.incomeService = incomeService;
    }
    findAll(scope, query) {
        return this.incomeService.findAll(scope.familyAccountId, query);
    }
    findOne(scope, id) {
        return this.incomeService.findOne(scope.familyAccountId, id);
    }
    create(scope, user, dto) {
        return this.incomeService.create(scope.familyAccountId, user.userId, dto, user.role);
    }
    update(scope, user, id, dto) {
        return this.incomeService.update(scope.familyAccountId, id, dto, user.role);
    }
    remove(scope, user, id) {
        return this.incomeService.softDelete(scope.familyAccountId, id, user.role);
    }
    cancelRecurrence(scope, user, id) {
        return this.incomeService.cancelRecurrence(scope.familyAccountId, id, user.role);
    }
};
exports.IncomeController = IncomeController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, family_scope_decorator_1.FamilyScopeParam)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, query_incomes_dto_1.QueryIncomesDto]),
    __metadata("design:returntype", Promise)
], IncomeController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)(':id'),
    __param(0, (0, family_scope_decorator_1.FamilyScopeParam)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], IncomeController.prototype, "findOne", null);
__decorate([
    (0, plan_decorators_1.MemberWriteRequiresPlan)(),
    (0, common_1.Post)(),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    __param(0, (0, family_scope_decorator_1.FamilyScopeParam)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, create_income_dto_1.CreateIncomeDto]),
    __metadata("design:returntype", Promise)
], IncomeController.prototype, "create", null);
__decorate([
    (0, plan_decorators_1.MemberWriteRequiresPlan)(),
    (0, common_1.Patch)(':id'),
    __param(0, (0, family_scope_decorator_1.FamilyScopeParam)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String, update_income_dto_1.UpdateIncomeDto]),
    __metadata("design:returntype", Promise)
], IncomeController.prototype, "update", null);
__decorate([
    (0, plan_decorators_1.MemberWriteRequiresPlan)(),
    (0, common_1.Delete)(':id'),
    (0, common_1.HttpCode)(common_1.HttpStatus.NO_CONTENT),
    __param(0, (0, family_scope_decorator_1.FamilyScopeParam)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String]),
    __metadata("design:returntype", Promise)
], IncomeController.prototype, "remove", null);
__decorate([
    (0, plan_decorators_1.MemberWriteRequiresPlan)(),
    (0, common_1.Post)(':id/cancel-recurrence'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, family_scope_decorator_1.FamilyScopeParam)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String]),
    __metadata("design:returntype", Promise)
], IncomeController.prototype, "cancelRecurrence", null);
exports.IncomeController = IncomeController = __decorate([
    (0, common_1.Controller)('incomes'),
    __metadata("design:paramtypes", [income_service_1.IncomeService])
], IncomeController);
//# sourceMappingURL=income.controller.js.map