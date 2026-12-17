import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from "typeorm";
import { Swap } from "./Swap";
import { User } from "./User";

@Entity("reviews")
@Unique(["swapId", "reviewerId"])
export class Review {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  swapId: string;

  @ManyToOne(() => Swap, { onDelete: "CASCADE" })
  @JoinColumn({ name: "swapId" })
  swap: Swap;

  @Column({ type: "uuid" })
  reviewerId: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "reviewerId" })
  reviewer: User;

  @Column({ type: "uuid" })
  revieweeId: string;

  @Column({ type: "int" })
  rating: number;

  @Column({ type: "text", default: "" })
  comment: string;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;
}
