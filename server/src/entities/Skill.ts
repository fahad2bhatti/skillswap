import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Entity("skills")
export class Skill {
  @PrimaryGeneratedColumn()
  id: number;

  @Index({ unique: true })
  @Column({ type: "varchar", length: 60 })
  name: string;

  @Column({ type: "varchar", length: 40 })
  category: string;
}
