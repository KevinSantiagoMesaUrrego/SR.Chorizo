import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Role, User } from '../entities';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly repo: Repository<User>) {}

  findByUsername(username: string) {
    return this.repo.findOne({ where: { username } });
  }

  findById(id: string) {
    return this.repo.findOne({ where: { id } });
  }

  list() {
    return this.repo.find({ select: ['id', 'username', 'nombre', 'role', 'activo', 'createdAt'] });
  }

  async create(data: { username: string; nombre: string; password: string; role: Role }) {
    if (await this.findByUsername(data.username)) {
      throw new ConflictException('El usuario ya existe');
    }
    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await this.repo.save(
      this.repo.create({ username: data.username, nombre: data.nombre, role: data.role, passwordHash }),
    );
    return { id: user.id, username: user.username, nombre: user.nombre, role: user.role };
  }
}
