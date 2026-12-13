import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

export enum Role {
  CAJERO = 'CAJERO',
  JEFE_TURNO = 'JEFE_TURNO',
  GERENTE = 'GERENTE',
}

/** MER: USUARIOS */
@Entity('usuarios')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** El MER contempla "email"; el MVP entra con un usuario corto, más rápido de teclear en caja. */
  @Column({ unique: true })
  username: string;

  @Column()
  nombre: string;

  /** Columna "password" del MER: guarda el hash bcrypt, nunca la contraseña en claro. */
  @Column({ name: 'password' })
  passwordHash: string;

  @Column({ name: 'rol', type: 'simple-enum', enum: Role, default: Role.CAJERO })
  role: Role;

  @Column({ default: true })
  activo: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
