import {
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { Category, CategoryType, Role } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { PlanService } from '../plan/plan.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

/**
 * CategoryService — CRUD de categorias de gastos com cor e ícone.
 * ARCHITECTURE §3.2 — MÓDULO CATEGORIES — TAREFA 17.
 *
 * Isolamento multi-tenant (RN-01 / §8.3): TODAS as queries filtram por
 * `familyAccountId`, derivado exclusivamente do JWT pelo FamilyScopeInterceptor.
 * Nenhum método aceita familyAccountId de query/body.
 */
@Injectable()
export class CategoryService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly planService?: PlanService,
  ) {}

  /**
   * Lista todas as categorias do workspace familiar autenticado.
   * Permite filtro opcional por tipo (EXPENSE | INCOME).
   * Escopo obrigatório por familyAccountId (RN-01 / §8.3).
   */
  async findAll(
    familyAccountId: string,
    type?: CategoryType,
  ): Promise<Category[]> {
    return this.prisma.category.findMany({
      where: {
        familyAccountId,
        ...(type !== undefined ? { type } : {}),
      },
      orderBy: { name: 'asc' },
    });
  }

  /**
   * Cria uma categoria no workspace familiar autenticado.
   * O familyAccountId é derivado exclusivamente do JWT (RN-01 / §8.3).
   */
  async create(
    familyAccountId: string,
    dto: CreateCategoryDto,
    userRole?: Role,
  ): Promise<Category> {
    const type = dto.type ?? CategoryType.EXPENSE;

    if (this.planService) {
      if (userRole) {
        await this.planService.assertMemberCanWrite(familyAccountId, userRole);
      }
      await this.planService.assertCanCreateCategory(familyAccountId, type);
    }

    return this.prisma.category.create({
      data: {
        name: dto.name.trim(),
        color: dto.color,
        icon: dto.icon.trim(),
        type,
        familyAccountId,
      },
    });
  }

  /**
   * Atualiza parcialmente uma categoria do workspace autenticado.
   * Retorna 404 se a categoria não pertencer ao workspace (RN-01 / §8.3).
   */
  async update(
    familyAccountId: string,
    id: string,
    dto: UpdateCategoryDto,
    userRole?: Role,
  ): Promise<Category> {
    if (this.planService && userRole) {
      await this.planService.assertMemberCanWrite(familyAccountId, userRole);
    }

    await this.findOneOrFail(familyAccountId, id);

    return this.prisma.category.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.color !== undefined ? { color: dto.color } : {}),
        ...(dto.icon !== undefined ? { icon: dto.icon.trim() } : {}),
      },
    });
  }

  /**
   * Remove uma categoria do workspace autenticado.
   * Bloqueia (409) se houver despesas vinculadas — inclusive soft-deleted,
   * pois a FK permanece válida e a restauração deve ser possível (RN-11).
   * Retorna 404 se a categoria não pertencer ao workspace (RN-01 / §8.3).
   */
  async remove(
    familyAccountId: string,
    id: string,
    userRole?: Role,
  ): Promise<void> {
    if (this.planService && userRole) {
      await this.planService.assertMemberCanWrite(familyAccountId, userRole);
    }

    await this.findOneOrFail(familyAccountId, id);

    const [linkedExpenses, linkedIncomes] = await Promise.all([
      this.prisma.expense.count({
        where: { categoryId: id, familyAccountId },
      }),
      this.prisma.income
        ? this.prisma.income.count({
            where: { categoryId: id, familyAccountId },
          })
        : Promise.resolve(0),
    ]);

    if (linkedExpenses > 0 || linkedIncomes > 0) {
      throw new ConflictException(
        'Não é possível excluir uma categoria com lançamentos vinculados.',
      );
    }

    await this.prisma.category.delete({ where: { id } });
  }

  /**
   * Busca uma categoria garantindo o escopo familiar.
   * Retorna 404 quando inexistente OU pertencente a outro workspace,
   * evitando vazamento de dados entre tenants (RN-01 / §8.3).
   */
  private async findOneOrFail(
    familyAccountId: string,
    id: string,
  ): Promise<Category> {
    const category = await this.prisma.category.findFirst({
      where: { id, familyAccountId },
    });

    if (!category) {
      throw new NotFoundException('Categoria não encontrada.');
    }

    return category;
  }
}
