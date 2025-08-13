from pydantic import BaseModel, Field
from typing import Optional, Literal
from datetime import datetime
from bson import ObjectId

class PyObjectId(ObjectId):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid ObjectId")
        return ObjectId(v)

    @classmethod
    def __get_pydantic_json_schema__(cls, _schema_generator, field_schema):
        field_schema.update(type="string")
        return field_schema

CategoryType = Literal['Programming', 'AI/ML', 'Data Science', 'Web Development', 'Mobile Development']

class BookBase(BaseModel):
    title: str
    author: str
    language: str = "English"
    publisher: str
    publicationDate: str
    description: str
    category: CategoryType
    rating: float
    pages: int
    
class BookCreate(BookBase):
    pass

class BookInDB(BookBase):
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    coverImage: str  # URL de l'image de couverture
    epubUrl: Optional[str] = None  # URL du fichier EPUB
    readOnlineUrl: Optional[str] = None  # URL pour lire en ligne
    created_at: datetime = Field(default_factory=datetime.now)
    updated_at: datetime = Field(default_factory=datetime.now)
    
    model_config = {
        "populate_by_name": True,
        "arbitrary_types_allowed": True,
        "json_encoders": {
            ObjectId: str
        }
    }

class BookResponse(BookBase):
    id: str
    coverImage: str
    epubUrl: Optional[str] = None
    readOnlineUrl: Optional[str] = None
    
    model_config = {
        "from_attributes": True
    }

class BookFile(BaseModel):
    book_id: Optional[str] = None
    title: str
