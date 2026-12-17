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
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConfirmRolloverDto = void 0;
const client_1 = require("@prisma/client");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
class ConfirmRolloverDto {
}
exports.ConfirmRolloverDto = ConfirmRolloverDto;
__decorate([
    (0, class_validator_1.IsEnum)(client_1.RolloverAction, {
        message: 'action deve ser CARRY_OVER, ADJUST ou RESET.',
    }),
    __metadata("design:type", String)
], ConfirmRolloverDto.prototype, "action", void 0);
__decorate([
    (0, class_validator_1.ValidateIf)((dto) => dto.action === client_1.RolloverAction.ADJUST),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)({ message: 'customBalance deve ser um inteiro em centavos.' }),
    __metadata("design:type", Number)
], ConfirmRolloverDto.prototype, "customBalance", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(12),
    __metadata("design:type", Number)
], ConfirmRolloverDto.prototype, "month", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(2000),
    (0, class_validator_1.Max)(2100),
    __metadata("design:type", Number)
], ConfirmRolloverDto.prototype, "year", void 0);
//# sourceMappingURL=confirm-rollover.dto.js.map